import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { MeetingAnalysis, MeetingGoal, MeetingFormValues } from '../types'

const PAGE_WIDTH = 612
const PAGE_HEIGHT = 792
const MARGIN = 72

const COLORS = {
  primaryText: '#1F2937',
  secondaryText: '#6B7280',
  accent: '#2563EB',
  success: '#059669',
  warning: '#D97706',
  error: '#DC2626',
  border: '#E5E7EB',
  sectionBg: '#F9FAFB',
  tableHeaderBg: '#F3F4F6',
  white: '#FFFFFF',
}

const HOURLY_RATE = 100
const PDF_CREATOR = 'Could This Be An Email?'

export interface PdfReportOptions {
  analysis: MeetingAnalysis
  preparedBy?: string
  websiteUrl: string
  confidential?: boolean
}

export interface PdfReportResult {
  fileName: string
  fileSizeBytes: number
  reportId: string
}

interface FactorRow {
  criteria: string
  value: string
  impact: number
}

export function exportMeetingAssessmentPdf({
  analysis,
  preparedBy = 'Anonymous User',
  websiteUrl,
  confidential = false,
}: PdfReportOptions): PdfReportResult {
  const reportId = formatReportId(analysis.id)
  const generatedAt = analysis.createdAt ? new Date(analysis.createdAt) : new Date()
  const generatedDate = formatLongDate(generatedAt)
  const score = analysis.score
  const classification = getClassification(score)

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
    compress: true,
    putOnlyUsedFonts: true,
  })

  doc.setProperties({
    title: 'Meeting Necessity Assessment',
    subject: 'Meeting necessity and efficiency analysis',
    author: preparedBy,
    creator: PDF_CREATOR,
    keywords: 'meeting assessment, productivity, collaboration, efficiency',
  })

  renderPageOne({
    doc,
    analysis,
    reportId,
    generatedDate,
    preparedBy,
    classification,
  })

  doc.addPage()
  renderPageTwo({
    doc,
    analysis,
    classification,
  })

  if (score <= 30) {
    applyWatermark(doc, 'DRAFT')
  }

  if (confidential) {
    applyWatermark(doc, 'CONFIDENTIAL', '#E5E7EB')
  }

  addFooter(doc, websiteUrl)

  const fileName = `meeting-assessment-${formatDateForFile(generatedAt)}-${reportId.toLowerCase()}.pdf`
  const fileSizeBytes = doc.output('blob').size
  doc.save(fileName)

  return {
    fileName,
    fileSizeBytes,
    reportId,
  }
}

function renderPageOne({
  doc,
  analysis,
  reportId,
  generatedDate,
  preparedBy,
  classification,
}: {
  doc: jsPDF
  analysis: MeetingAnalysis
  reportId: string
  generatedDate: string
  preparedBy: string
  classification: Classification
}) {
  drawHeader({
    doc,
    pageTitle: 'Meeting Necessity Assessment',
    reportId,
    generatedDate,
    preparedBy,
  })

  const score = analysis.score
  const values = analysis.values

  const heroY = 138
  const heroHeight = 148
  drawSectionCard(doc, MARGIN, heroY, PAGE_WIDTH - MARGIN * 2, heroHeight)

  const leftX = MARGIN + 18
  const leftY = heroY + 34

  doc.setTextColor(COLORS.secondaryText)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('ASSESSMENT SCORE', leftX, leftY)

  doc.setTextColor(COLORS.primaryText)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(46)
  doc.text(`${formatScore(score)}/100`, leftX, leftY + 44)

  drawBadge(doc, {
    x: leftX,
    y: leftY + 56,
    label: classification.label,
    color: classification.color,
  })

  drawGauge(doc, {
    centerX: PAGE_WIDTH - MARGIN - 140,
    centerY: heroY + 100,
    radius: 62,
    score,
  })

  const detailsY = heroY + heroHeight + 16
  const detailsHeight = 136
  drawSectionCard(doc, MARGIN, detailsY, PAGE_WIDTH - MARGIN * 2, detailsHeight)
  drawSectionTitle(doc, 'Meeting Details', MARGIN + 14, detailsY + 20)

  const detailsRows: Array<[string, string]> = [
    ['Meeting Subject', values.topic || 'Untitled meeting request'],
    ['Attendees', `${values.attendees} people`],
    ['Duration', `${values.duration} minutes`],
    ['Primary Objective', formatGoal(values.goal)],
    ['Agenda Provided', values.docsShared ? 'Yes' : 'No'],
    ['Time Sensitivity', values.canWait ? 'Can wait' : 'Cannot wait'],
  ]

  drawKeyValueRows(doc, {
    x: MARGIN + 14,
    y: detailsY + 38,
    width: PAGE_WIDTH - MARGIN * 2 - 28,
    rows: detailsRows,
    rowHeight: 16,
  })

  const financialY = detailsY + detailsHeight + 14
  const financialHeight = 152
  drawSectionCard(doc, MARGIN, financialY, PAGE_WIDTH - MARGIN * 2, financialHeight)
  drawSectionTitle(doc, 'Cost Analysis', MARGIN + 14, financialY + 20)

  const individualMinutes = values.duration
  const collectiveHours = (values.duration * values.attendees) / 60
  const estimatedCost = collectiveHours * HOURLY_RATE
  const timeSaved = analysis.recommendation.timeSavedHours
  const costSaved = analysis.recommendation.costSaved ?? timeSaved * HOURLY_RATE
  const efficiencyGain = collectiveHours > 0 ? (timeSaved / collectiveHours) * 100 : 0

  const costRows: Array<[string, string]> = [
    ['Individual Time Investment', `${individualMinutes} minutes`],
    ['Collective Time Cost', `${collectiveHours.toFixed(2)} hours`],
    ['Estimated Monetary Cost', formatCurrency(estimatedCost)],
    ['Rate Assumption', '$100/hour average labor rate'],
    ['If Alternative Used - Time Saved', `${timeSaved.toFixed(2)} hours`],
    ['If Alternative Used - Cost Saved', formatCurrency(costSaved)],
    ['Efficiency Gain', `${Math.max(0, efficiencyGain).toFixed(1)}%`],
  ]

  drawKeyValueRows(doc, {
    x: MARGIN + 14,
    y: financialY + 38,
    width: PAGE_WIDTH - MARGIN * 2 - 28,
    rows: costRows,
    rowHeight: 15,
  })

  const recommendationY = financialY + financialHeight + 12
  const recommendationHeight = 94
  drawSectionCard(doc, MARGIN, recommendationY, PAGE_WIDTH - MARGIN * 2, recommendationHeight)
  drawSectionTitle(doc, 'Recommended Alternative', MARGIN + 14, recommendationY + 20)

  const altLabel = getAlternativeLabel(analysis)
  const rationale = getRecommendationRationale(analysis)
  doc.setTextColor(COLORS.primaryText)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text(altLabel, MARGIN + 14, recommendationY + 40)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(COLORS.secondaryText)
  const wrappedRationale = doc.splitTextToSize(rationale, PAGE_WIDTH - MARGIN * 2 - 28)
  doc.text(wrappedRationale, MARGIN + 14, recommendationY + 58)
}

function renderPageTwo({
  doc,
  analysis,
  classification,
}: {
  doc: jsPDF
  analysis: MeetingAnalysis
  classification: Classification
}) {
  drawSimplePageHeader(doc, 'Detailed Analysis')

  let y = MARGIN + 42
  drawSectionTitle(doc, 'Assessment Factors', MARGIN, y)
  y += 10

  const factorRows = getAssessmentFactorRows(analysis.values)

  autoTable(doc, {
    startY: y + 8,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Evaluation Criteria', 'Value', 'Impact']],
    body: factorRows.map((row) => [
      row.criteria,
      row.value,
      formatImpact(row.impact),
    ]),
    tableLineColor: COLORS.border,
    tableLineWidth: 1,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 10,
      textColor: COLORS.primaryText,
      cellPadding: 8,
      lineColor: COLORS.border,
      lineWidth: 1,
      valign: 'middle',
    },
    headStyles: {
      fillColor: COLORS.tableHeaderBg,
      textColor: COLORS.primaryText,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fillColor: COLORS.white,
    },
    alternateRowStyles: {
      fillColor: COLORS.sectionBg,
    },
    columnStyles: {
      0: { cellWidth: 270 },
      1: { halign: 'left', cellWidth: 120 },
      2: { halign: 'center', cellWidth: 78 },
    },
  })

  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 220
  y += 18

  const strengths = getStrengths(analysis)
  const concerns = getConcerns(analysis)
  const optimizations = getOptimizationRecommendations(analysis)

  y = drawBulletSection(doc, 'Strengths Identified', strengths, y)
  y = drawBulletSection(doc, 'Concerns Identified', concerns, y + 8)
  y = drawNumberedSection(doc, 'Optimization Recommendations', optimizations, y + 8)

  if (analysis.score <= 60) {
    y += 10
    const templateTitle = 'Alternative Communication Template'
    drawSectionTitle(doc, templateTitle, MARGIN, y)
    y += 8
    drawSectionCard(doc, MARGIN, y, PAGE_WIDTH - MARGIN * 2, 180)

    const templateLines = getProfessionalTemplate(analysis)
    doc.setTextColor(COLORS.primaryText)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(templateLines, MARGIN + 12, y + 18)
  } else if (classification.tone === 'positive' && analysis.score >= 80) {
    y += 8
    drawSectionTitle(doc, 'Best Practices Met', MARGIN, y)
    y += 6
    drawSectionCard(doc, MARGIN, y, PAGE_WIDTH - MARGIN * 2, 70)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(COLORS.primaryText)
    const bestPracticeText = doc.splitTextToSize(
      'This request meets strong meeting-quality thresholds. Retain momentum by sharing agenda context 24 hours in advance, assigning a facilitator, and documenting clear owner-based next steps.',
      PAGE_WIDTH - MARGIN * 2 - 24,
    )
    doc.text(bestPracticeText, MARGIN + 12, y + 18)
  }
}

function drawHeader({
  doc,
  pageTitle,
  reportId,
  generatedDate,
  preparedBy,
}: {
  doc: jsPDF
  pageTitle: string
  reportId: string
  generatedDate: string
  preparedBy: string
}) {
  const logoX = MARGIN
  const logoY = MARGIN - 6
  drawRoundedRect(doc, logoX, logoY, 40, 40, COLORS.white, COLORS.border)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(COLORS.secondaryText)
  doc.text('LOGO', logoX + 20, logoY + 24, { align: 'center' })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(21)
  doc.setTextColor(COLORS.accent)
  doc.text(pageTitle, PAGE_WIDTH - MARGIN, MARGIN + 8, {
    align: 'right',
  })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(COLORS.secondaryText)
  doc.text(`Date generated: ${generatedDate}`, PAGE_WIDTH - MARGIN, MARGIN + 24, {
    align: 'right',
  })
  doc.text(`Report ID: ${reportId}`, PAGE_WIDTH - MARGIN, MARGIN + 38, {
    align: 'right',
  })
  doc.text(`Prepared by: ${preparedBy}`, PAGE_WIDTH - MARGIN, MARGIN + 52, {
    align: 'right',
  })
}

function drawSimplePageHeader(doc: jsPDF, title: string) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(COLORS.accent)
  doc.text(title, MARGIN, MARGIN + 8)
  doc.setDrawColor(COLORS.border)
  doc.line(MARGIN, MARGIN + 18, PAGE_WIDTH - MARGIN, MARGIN + 18)
}

function drawGauge(
  doc: jsPDF,
  {
    centerX,
    centerY,
    radius,
    score,
  }: {
    centerX: number
    centerY: number
    radius: number
    score: number
  },
) {
  drawGradientArc(doc, centerX, centerY, radius, 180, 126, '#FCA5A5', COLORS.error)
  drawGradientArc(doc, centerX, centerY, radius, 126, 72, '#FCD34D', COLORS.warning)
  drawGradientArc(doc, centerX, centerY, radius, 72, 0, '#86EFAC', COLORS.success)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(COLORS.secondaryText)
  doc.text('0', centerX - radius + 2, centerY + 16)
  doc.text('50', centerX - 8, centerY - radius + 14)
  doc.text('100', centerX + radius - 14, centerY + 16)

  const angle = 180 - (Math.max(0, Math.min(100, score)) / 100) * 180
  const needlePoint = polarPoint(centerX, centerY, radius - 12, angle)
  doc.setDrawColor(COLORS.primaryText)
  doc.setLineWidth(1.5)
  doc.line(centerX, centerY, needlePoint.x, needlePoint.y)
  doc.setFillColor(COLORS.primaryText)
  doc.circle(centerX, centerY, 2.2, 'F')
}

function drawGradientArc(
  doc: jsPDF,
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  startColor: string,
  endColor: string,
) {
  const steps = 28
  for (let index = 0; index < steps; index += 1) {
    const t0 = index / steps
    const t1 = (index + 1) / steps
    const a0 = startAngle + (endAngle - startAngle) * t0
    const a1 = startAngle + (endAngle - startAngle) * t1
    const color = interpolateColor(startColor, endColor, t0)

    doc.setDrawColor(color)
    doc.setLineWidth(4)
    const p0 = polarPoint(centerX, centerY, radius, a0)
    const p1 = polarPoint(centerX, centerY, radius, a1)
    doc.line(p0.x, p0.y, p1.x, p1.y)
  }
}

function drawSectionCard(doc: jsPDF, x: number, y: number, width: number, height: number) {
  drawRoundedRect(doc, x, y, width, height, COLORS.sectionBg, COLORS.border)
}

function drawRoundedRect(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  fillColorHex: string,
  borderColorHex: string,
) {
  doc.setFillColor(fillColorHex)
  doc.setDrawColor(borderColorHex)
  doc.setLineWidth(1)
  doc.roundedRect(x, y, width, height, 6, 6, 'FD')
}

function drawSectionTitle(doc: jsPDF, text: string, x: number, y: number) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(COLORS.primaryText)
  doc.text(text, x, y)
}

function drawKeyValueRows(
  doc: jsPDF,
  {
    x,
    y,
    width,
    rows,
    rowHeight,
  }: {
    x: number
    y: number
    width: number
    rows: Array<[string, string]>
    rowHeight: number
  },
) {
  const labelWidth = width * 0.38
  rows.forEach(([label, value], rowIndex) => {
    const rowY = y + rowIndex * rowHeight

    doc.setDrawColor(COLORS.border)
    doc.setLineWidth(0.5)
    doc.line(x, rowY + 4, x + width, rowY + 4)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(COLORS.primaryText)
    doc.text(`${label}:`, x, rowY)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(COLORS.secondaryText)
    const wrappedValue = doc.splitTextToSize(value, width - labelWidth - 12)
    doc.text(wrappedValue, x + labelWidth, rowY)
  })
}

function drawBadge(
  doc: jsPDF,
  {
    x,
    y,
    label,
    color,
  }: {
    x: number
    y: number
    label: string
    color: string
  },
) {
  const textWidth = doc.getTextWidth(label)
  const badgeWidth = textWidth + 18
  doc.setFillColor(color)
  doc.setDrawColor(color)
  doc.roundedRect(x, y, badgeWidth, 18, 4, 4, 'FD')
  doc.setTextColor(COLORS.white)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(label, x + badgeWidth / 2, y + 12, { align: 'center' })
}

function getAssessmentFactorRows(values: MeetingFormValues): FactorRow[] {
  const participantImpact = values.attendees > 8 ? -30 : values.attendees > 5 ? -10 : values.attendees <= 3 ? 15 : 0
  const durationImpact = values.duration > 60 ? -15 : values.duration <= 30 ? 10 : 0
  const objectiveImpact: Record<MeetingGoal, number> = {
    '': 0,
    share_update: -25,
    make_decision: 25,
    brainstorm: 20,
    solve_problem: 20,
    build_alignment: 0,
    other: 0,
  }
  const docsImpact = values.docsShared ? 10 : -20
  const authorityPresent = values.goal === 'make_decision'
  const authorityImpact = authorityPresent ? 10 : -5
  const timeSensitivityImpact = values.canWait ? -15 : 5

  return [
    {
      criteria: 'Participant Count',
      value: `${values.attendees}`,
      impact: participantImpact,
    },
    {
      criteria: 'Meeting Duration',
      value: `${values.duration} min`,
      impact: durationImpact,
    },
    {
      criteria: 'Primary Objective Clarity',
      value: formatGoal(values.goal),
      impact: objectiveImpact[values.goal],
    },
    {
      criteria: 'Pre-Meeting Documentation',
      value: values.docsShared ? 'Yes' : 'No',
      impact: docsImpact,
    },
    {
      criteria: 'Decision-Making Authority Present',
      value: authorityPresent ? 'Yes' : 'No',
      impact: authorityImpact,
    },
    {
      criteria: 'Time Sensitivity',
      value: values.canWait ? 'Can wait' : 'Cannot wait',
      impact: timeSensitivityImpact,
    },
  ]
}

function getStrengths(analysis: MeetingAnalysis): string[] {
  const values = analysis.values
  const strengths: string[] = []

  if (values.goal === 'make_decision') {
    strengths.push('Objective is decision-focused, which benefits from synchronous alignment.')
  }
  if (values.goal === 'brainstorm' || values.goal === 'solve_problem') {
    strengths.push('Collaborative objective supports real-time ideation and issue resolution.')
  }
  if (values.attendees <= 3) {
    strengths.push('Participant count is lean, increasing meeting efficiency.')
  }
  if (values.docsShared) {
    strengths.push('Pre-meeting documentation is available, reducing in-call context sync time.')
  }
  if (values.duration <= 30) {
    strengths.push('Duration is time-boxed for focused outcomes.')
  }

  if (strengths.length < 3) {
    strengths.push('Scoring model still identified actionable optimization opportunities.')
  }

  return strengths.slice(0, 3)
}

function getConcerns(analysis: MeetingAnalysis): string[] {
  const values = analysis.values
  const concerns: string[] = []

  if (values.topic.toLowerCase().includes('status update')) {
    concerns.push('Subject appears update-driven, which is commonly better handled asynchronously.')
  }
  if (values.goal === 'share_update') {
    concerns.push('Primary objective is informational rather than decision-driven.')
  }
  if (values.attendees > 5) {
    concerns.push('Participant volume introduces coordination overhead and idle time.')
  }
  if (values.duration > 60) {
    concerns.push('Duration exceeds one hour, raising focus and opportunity-cost risks.')
  }
  if (!values.docsShared) {
    concerns.push('Lack of pre-reads increases contextual catch-up during live time.')
  }
  if (values.canWait) {
    concerns.push('Request is not time-sensitive, reducing urgency for a synchronous session.')
  }

  if (concerns.length < 3) {
    concerns.push('No critical blockers detected, but further optimization is still advised.')
  }

  return concerns.slice(0, 3)
}

function getOptimizationRecommendations(analysis: MeetingAnalysis): string[] {
  const values = analysis.values
  const recommendations: string[] = []

  if (!values.docsShared) {
    recommendations.push('Distribute an agenda and decision context at least 24 hours in advance.')
  }
  if (values.attendees > 5) {
    recommendations.push('Reduce invitees to essential decision-makers and accountable contributors.')
  }
  if (values.duration > 30) {
    recommendations.push('Time-box the meeting to 30 minutes with explicit topic windows.')
  }
  if (values.goal === 'share_update') {
    recommendations.push('Move status broadcasting to a written update and reserve live time for blockers.')
  }
  if (values.canWait) {
    recommendations.push('Batch this request into the next async cycle unless immediate decisions are needed.')
  }

  while (recommendations.length < 3) {
    recommendations.push('Close each session with owner-assigned next steps and target completion dates.')
  }

  return recommendations.slice(0, 3)
}

function drawBulletSection(doc: jsPDF, title: string, points: string[], startY: number): number {
  drawSectionTitle(doc, title, MARGIN, startY)
  let y = startY + 14
  points.forEach((point) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(COLORS.primaryText)
    const wrapped = doc.splitTextToSize(point, PAGE_WIDTH - MARGIN * 2 - 18)
    doc.text('-', MARGIN + 2, y)
    doc.text(wrapped, MARGIN + 12, y)
    y += wrapped.length * 12 + 4
  })
  return y
}

function drawNumberedSection(doc: jsPDF, title: string, points: string[], startY: number): number {
  drawSectionTitle(doc, title, MARGIN, startY)
  let y = startY + 14
  points.forEach((point, index) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(COLORS.primaryText)
    const wrapped = doc.splitTextToSize(point, PAGE_WIDTH - MARGIN * 2 - 22)
    doc.text(`${index + 1}.`, MARGIN, y)
    doc.text(wrapped, MARGIN + 14, y)
    y += wrapped.length * 12 + 4
  })
  return y
}

function getProfessionalTemplate(analysis: MeetingAnalysis): string[] {
  const values = analysis.values
  const responseDate = new Date(Date.now() + 48 * 60 * 60 * 1000)
  const responseBy = formatLongDate(responseDate)

  const body = normalizeTemplateForBusiness(analysis.template)
  return [
    `Subject: Re: ${values.topic || 'Meeting request'}`,
    '',
    'Dear Team,',
    '',
    "After reviewing this request, I propose we handle this asynchronously to respect everyone's time.",
    'Please review the following summary:',
    '',
    ...body.map((line) => `  ${line}`),
    '',
    `Please respond by ${responseBy}. If this approach does not address your needs, we can schedule a focused 15-minute call.`,
    '',
    'Best regards,',
    '[Name]',
  ]
}

function normalizeTemplateForBusiness(template: string): string[] {
  const cleaned = template
    .replace(/[^\x20-\x7E\n]/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (cleaned.length === 0) {
    return [
      '- Current status: [update]',
      '- Key blockers: [list blockers]',
      '- Next actions and owners: [list actions]',
    ]
  }

  return cleaned
}

function getRecommendationRationale(analysis: MeetingAnalysis): string {
  const score = analysis.score
  const goal = formatGoal(analysis.values.goal)

  if (score <= 30) {
    return `This request is strongly advised against in its current format. The meeting objective (${goal}) can be addressed with materially lower coordination cost through asynchronous communication. Redirecting to the recommended channel preserves execution speed while protecting collective focus time.`
  }

  if (score <= 60) {
    return `Assessment indicates borderline meeting value. For this ${goal.toLowerCase()} objective, an asynchronous-first workflow is likely to deliver comparable outcomes with less collective time investment. Reserve live discussion only for unresolved questions after stakeholders review the shared update.`
  }

  return `This request aligns with meeting-efficiency criteria and may proceed. To maintain operational discipline, enforce agenda-led facilitation, decision ownership, and documented next steps. These controls preserve the value indicated by the current assessment score.`
}

function getAlternativeLabel(analysis: MeetingAnalysis): string {
  const method = analysis.recommendation.method
  if (method === 'slack') {
    return 'Slack Update'
  }
  if (method === 'email') {
    return 'Email Brief'
  }
  if (method === 'video') {
    return 'Loom-Style Async Video'
  }
  if (method === 'doc') {
    return 'Shared Document'
  }
  return 'Proceed with Meeting'
}

function addFooter(doc: jsPDF, websiteUrl: string) {
  const totalPages = doc.getNumberOfPages()
  const generatedByPrefix = 'Generated by Could This Be An Email? | '
  const disclaimer =
    'This assessment is advisory only. Meeting decisions should consider organizational context and stakeholder needs.'

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(COLORS.border)
    doc.setLineWidth(0.75)
    doc.line(MARGIN, PAGE_HEIGHT - 48, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 48)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(COLORS.secondaryText)
    doc.text(generatedByPrefix, MARGIN, PAGE_HEIGHT - 34)
    doc.setTextColor(COLORS.accent)
    doc.textWithLink(websiteUrl, MARGIN + doc.getTextWidth(generatedByPrefix), PAGE_HEIGHT - 34, {
      url: websiteUrl,
    })

    doc.setTextColor(COLORS.secondaryText)
    doc.text(`Page ${page} of ${totalPages}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 34, {
      align: 'center',
    })
    doc.text(disclaimer, PAGE_WIDTH / 2, PAGE_HEIGHT - 20, {
      align: 'center',
    })
  }
}

function applyWatermark(doc: jsPDF, text: string, color: string = '#F3F4F6') {
  const totalPages = doc.getNumberOfPages()
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(62)
    doc.setTextColor(color)
    doc.text(text, PAGE_WIDTH / 2, PAGE_HEIGHT / 2, {
      align: 'center',
      angle: 35,
    })
  }
}

function getClassification(score: number): Classification {
  if (score <= 30) {
    return {
      label: 'NOT RECOMMENDED',
      color: COLORS.error,
      tone: 'critical',
    }
  }
  if (score <= 60) {
    return {
      label: 'REQUIRES JUSTIFICATION',
      color: COLORS.warning,
      tone: 'caution',
    }
  }
  return {
    label: 'APPROVED',
    color: COLORS.success,
    tone: 'positive',
  }
}

type Classification = {
  label: string
  color: string
  tone: 'critical' | 'caution' | 'positive'
}

function formatGoal(goal: MeetingGoal): string {
  if (goal === 'share_update') {
    return 'Share update'
  }
  if (goal === 'make_decision') {
    return 'Make decision'
  }
  if (goal === 'brainstorm') {
    return 'Brainstorm'
  }
  if (goal === 'solve_problem') {
    return 'Solve problem'
  }
  if (goal === 'build_alignment') {
    return 'Build alignment'
  }
  if (goal === 'other') {
    return 'Other'
  }
  return 'Not specified'
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.max(0, value))
}

function formatImpact(impact: number): string {
  if (impact > 0) {
    return `+${impact}`
  }
  if (impact < 0) {
    return `${impact}`
  }
  return '0'
}

function polarPoint(
  centerX: number,
  centerY: number,
  radius: number,
  angleDegrees: number,
): { x: number; y: number } {
  const radians = (Math.PI / 180) * angleDegrees
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY - radius * Math.sin(radians),
  }
}

function interpolateColor(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  const mix = {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  }

  return rgbToHex(mix.r, mix.g, mix.b)
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '')
  const value = parseInt(cleaned, 16)
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  }
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((part) => part.toString(16).padStart(2, '0'))
    .join('')}`
}

function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  })
}

function formatDateForFile(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function formatReportId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  if (cleaned.length >= 8) {
    return cleaned.slice(0, 8)
  }

  return `${cleaned}${crypto.randomUUID().replace(/-/g, '').slice(0, 8 - cleaned.length).toUpperCase()}`
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}

