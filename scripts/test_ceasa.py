import unittest
from datetime import date
from unittest.mock import patch
from ceasa import parse, listing, PRODUCTS

DAY = date(2026, 12, 22)
PDF = "22/12/2026 CEASA/RS - PORTO ALEGRE MAX MAIS FREQUENTE MÍNIMO\n" + "\n".join(
    name + " R$ 12.50 R$ 12.50 R$ 7.50" for name in PRODUCTS)


class TestCeasa(unittest.TestCase):
    def test_missing_price(self):
        no_quote = PDF.replace("12.50 R$ 12.50 R$ 7.50", "0.00 R$ 0.00 R$ 0.00", 1)
        self.assertNotIn("0", parse(no_quote, DAY))

    def test_catalog(self):
        self.assertGreaterEqual(len(set(PRODUCTS)), 30)
        self.assertEqual(len(PRODUCTS), len(set(PRODUCTS)))

    def test_order(self):
        self.assertEqual(parse(PDF, DAY)["12"], [750, 1250, 1250])

    def test_reject(self):
        for bad in [PDF.replace("22/12", "21/12"), PDF.replace("7.50", "15.00"),
                    PDF.replace("PORTO ALEGRE", "OUTRA"), PDF[:200],
                    PDF.replace("7.50", "0.00"), PDF.replace("MAX", "MIN")]:
            with self.assertRaises(ValueError):
                parse(bad, DAY)

    def test_unit_change(self):
        self.assertNotIn("12", parse(PDF.replace("Gaucho KG", "Gaucho CX"), DAY))

    @patch("ceasa.get", return_value=b'<tr data-id="1234567890123456"><div aria-label="Cotacao 22/12/2026.pdf">')
    def test_folder(self, get):
        page = '<a>2026</a><a href="folders/x">DEZEMBRO</a>'
        self.assertEqual(dict(listing(page, DAY)), {DAY: "1234567890123456"})
        self.assertFalse(dict(listing(page, date(2027, 12, 1))))


if __name__ == "__main__":
    unittest.main()
