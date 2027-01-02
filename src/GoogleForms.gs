/** @OnlyCurrentDoc */
function eksporSalingIsi() {
  const form = FormApp.getActiveForm()
  const questions = []
  const warnings = []
  const types = {
    TEXT: ['asTextItem','short'], PARAGRAPH_TEXT: ['asParagraphTextItem','text'],
    MULTIPLE_CHOICE: ['asMultipleChoiceItem','choice'], CHECKBOX: ['asCheckboxItem','multi'],
    LIST: ['asListItem','dropdown'], SCALE: ['asScaleItem','scale'],
    RATING: ['asRatingItem','rating'], DATE: ['asDateItem','date'], TIME: ['asTimeItem','time'],
    GRID:['asGridItem','choice'], CHECKBOX_GRID:['asCheckboxGridItem','multi']
  }
  let section
  for (const item of form.getItems()) {
    const kind = String(item.getType())
    const title = item.getTitle() || 'Pertanyaan '+(item.getIndex()+1)
    if (kind==='PAGE_BREAK') {
      section={id:'s'+item.getId(),title:title.slice(0,160),desc:(item.asPageBreakItem().getHelpText()||'').slice(0,800)}
      warnings.push(title+' — Periksa kembali alur bagian setelah impor JSON.')
      continue
    }
    const mapping = types[kind]
    if (!mapping || typeof item[mapping[0]] !== 'function') {
      warnings.push(title+' ('+kind+') dilewati.')
      continue
    }
    const field=item[mapping[0]]()
    const q={ section,type:mapping[1],text:title,help:field.getHelpText()||'',required:field.isRequired() }
    section=undefined
    if (kind==='GRID'||kind==='CHECKBOX_GRID') {
      questions.push({...q,type:kind==='GRID'?'grid':'multiGrid',rows:field.getRows(),options:field.getColumns()})
      continue
    }
    if (['MULTIPLE_CHOICE','CHECKBOX','LIST'].includes(kind)) {
      q.options=field.getChoices().map(c=>c.getValue())
      if (field.hasOtherOption && field.hasOtherOption()) {
        q.other=true
      }
    }
    if(kind==='SCALE')Object.assign(q,{low:field.getLowerBound(),high:field.getUpperBound(),left:field.getLeftLabel()||'',right:field.getRightLabel()||''})
    if(kind==='RATING')q.high=field.getRatingScaleLevel()
    if(kind==='DATE'&&!field.includesYear())warnings.push(title+' akan meminta tahun.')
    questions.push(q)
  }
  const data=JSON.stringify({format:'SalingIsi-GForms-1',title:form.getTitle(),desc:form.getDescription()||'',questions,warnings})
  const encoded=Utilities.base64Encode(data,Utilities.Charset.UTF_8)
  const html=HtmlService.createHtmlOutput('<p>'+questions.length+' pertanyaan siap diimpor.</p><a download="form-salingisi.json" href="data:application/json;base64,'+encoded+'">Unduh JSON</a>').setWidth(340).setHeight(120)
  FormApp.getUi().showModalDialog(html,'Ekspor ke SalingIsi')
}
