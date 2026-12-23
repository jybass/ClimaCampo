"""Coleta dos boletins de Porto Alegre. Execute na raiz do projeto."""
import io
import json
import re
import unicodedata
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen
from pypdf import PdfReader

FILE = Path("src/ceasa.json")
MONTHS = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
PRODUCTS = ["Alface Crespa DZ", "Abobora KG", "Abobrinha Italiana KG", "Beterraba KG",
            "Cebola Nacional KG", "Cenoura KG", "Laranja Suco KG", "Mandioca KG",
            "Milho Verde(3UN) BDJ", "Morango KG", "Pepino Salada KG", "Repolho Verde KG",
            "Tomate Gaucho KG", "Tomate Italiano KG", "Tomate Longa Vida KG"]


def get(url):
    with urlopen(url, timeout=35) as response:
        data = response.read(5_000_001)
    if len(data) > 5_000_000:
        raise ValueError("Arquivo acima do limite")
    return data


def listing(html, month):
    years = re.split(r'>\s*(20\d\d)\s*</a>', html)
    section = dict(zip(years[1::2], years[2::2])).get(str(month.year), "")
    for key, label in re.findall(r'folders/([\w-]+)[^"]*"[^>]*>(.*?)</a>', section, re.S):
        if re.sub('<[^>]+>', '', label).strip().lower() == MONTHS[month.month-1]:
            page = get("https://drive.google.com/drive/folders/" + key).decode()
            for row in page.split("<tr ")[1:]:
                item = re.search(r'data-id="([a-zA-Z0-9_-]{15,80})"', row)
                name = re.search(r'aria-label="Cota[çc][aã]o\s+(\d\d/\d\d/\d{4})\.pdf', row, re.I)
                if item and name:
                    day = datetime.strptime(name[1], "%d/%m/%Y").date()
                    if (day.year, day.month) == (month.year, month.month):
                        yield day, item[1]
            return


def parse(text, day):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    if ("CEASA/RS - PORTO ALEGRE" not in text or
            day.strftime("%d/%m/%Y") not in text[:200] or
            not re.search(r"MAX\s+MAIS FREQUENTE\s+MINIMO", text)):
        raise ValueError("Data, unidade ou ordem das colunas inesperada")
    prices = {}
    for line in text.splitlines():
        name, *fields = line.split("R$")
        if name.strip() not in PRODUCTS:
            continue
        idx = str(PRODUCTS.index(name.strip()))
        if len(fields) != 3 or not all(re.fullmatch(r"\d{1,5}[.,]\d\d", f.strip()) for f in fields):
            raise ValueError(line)
        low, usual, high = [int(re.sub(r"\D", "", f)) for f in reversed(fields)]
        if not 0 < low <= usual <= high or idx in prices:
            raise ValueError(line)
        prices[idx] = [low, usual, high]
    if len(prices) < 12:
        raise ValueError("Poucos produtos reconhecidos")
    return prices


def main():
    today = datetime.now(timezone(timedelta(hours=-3))).date()
    history = json.loads(FILE.read_text(encoding="utf8")) if FILE.exists() else []
    saved = {row["date"]: row for row in history}
    html = get("https://ceasa.rs.gov.br/cotacoes-de-precos").decode()
    links = dict(listing(html, today))
    if today.day <= 10:
        links.update(listing(html, today.replace(day=1)-timedelta(days=1)))
    if not links:
        raise RuntimeError("Nenhum boletim encontrado")
    failures = []
    for day, key in sorted(links.items(), reverse=True):
        stamp = day.isoformat()
        if day > today or saved.get(stamp, {}).get("id") == key:
            continue
        try:
            raw = get("https://drive.google.com/uc?export=download&id=" + key)
            if not raw.startswith(b"%PDF"):
                raise ValueError("PDF indisponível")
            pdf = PdfReader(io.BytesIO(raw))
            prices = parse("\n".join(p.extract_text() for p in pdf.pages), day)
            saved[stamp] = dict(date=stamp, id=key, prices=prices)
            print(stamp, len(prices), flush=True)
        except Exception as exc:
            print(stamp, str(exc)[:100], flush=True)
            failures.append(day)
    if not saved or max(saved) < max(d for d in links if d <= today).isoformat():
        raise RuntimeError("Último boletim não validado")
    rows = [saved[k] for k in sorted(saved, reverse=True)]
    FILE.write_text(json.dumps(rows, separators=(",", ":")) + "\n", encoding="utf8")
    if failures:
        print("Lacunas no histórico:", len(failures))


if __name__ == "__main__":
    main()
