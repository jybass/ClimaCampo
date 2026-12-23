// Google Apps Script. Cria um rascunho na conta de quem executar.
function criarAvaliacao() {
  const props = PropertiesService.getScriptProperties()
  let id = props.getProperty('formulario')
  const form = id ? FormApp.openById(id) : FormApp.create('Avaliação do ClimaCampo de Passo Fundo', false)
  props.setProperty('formulario', form.getId())
  if (!form.getItems().length) {
    form.setDescription('Atividade Extensionista II • Participação voluntária, cerca de 3 minutos. As respostas serão usadas para avaliar e melhorar o painel. Evite incluir nome, contato ou localização da propriedade.')
      .setCollectEmail(false).setLimitOneResponsePerUser(false).setPublishingSummary(false)
      .setConfirmationMessage('Obrigado por contribuir com a avaliação do painel!')
    const tarefa = ['Sim, sem dificuldade','Sim, com dificuldade','Não consegui','Não tentei']
    form.addMultipleChoiceItem().setTitle('Você conseguiu escolher uma área no mapa e ver a previsão para ela?').setChoiceValues(tarefa)
    form.addMultipleChoiceItem().setTitle('Conseguiu comparar a chuva no mesmo intervalo de dois anos?').setChoiceValues(tarefa)
    form.addMultipleChoiceItem().setTitle('Exemplo fictício — 12 mm de chuva com 75% de cobertura. O que os 75% indicam?').setChoiceValues(['A chance de chover','A parcela das leituras esperadas que estava disponível','A área em que choveu','Não sei'])
    form.addMultipleChoiceItem().setTitle('Como foi usar o painel no celular?').setChoiceValues(['Fácil','Razoável','Difícil','Não usei no celular'])
    form.addScaleItem().setTitle('Qual a utilidade das informações para planejar as atividades no campo?').setBounds(1,5).setLabels('Nenhuma','Muito alta')
    form.addParagraphTextItem().setTitle('Que dificuldade encontrou ou o que gostaria de melhorar? (opcional)')
  }
  console.log(form.getEditUrl())
  console.log('VITE_FORM_URL='+form.getPublishedUrl())
}
