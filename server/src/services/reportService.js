export function generateHealthReport(sessionData) {
  const {
    transcriptHistory = [],
    collectedData = {},
    sessionStartTime = new Date(),
  } = sessionData;

  // Determine if report is complete based on collected data
  const hasName = collectedData.patientName && collectedData.patientName.trim().length > 0;
  const hasComplaint = collectedData.chiefComplaint && collectedData.chiefComplaint.trim().length > 0;
  const hasSeverity = collectedData.severity !== undefined && collectedData.severity !== null;
  
  const isComplete = hasName && hasComplaint && hasSeverity && transcriptHistory.length >= 4;

  // Extract follow-up flags from transcript history
  let flaggedFollowUp = '';
  const urgentKeywords = [
    'chest pain',
    'difficulty breathing',
    'shortness of breath',
    'unconscious',
    'severe bleeding',
    'persistent vomiting',
    'confusion',
    'sudden onset',
    'emergency',
  ];

  const allText = [
    collectedData.chiefComplaint || '',
    collectedData.duration || '',
    collectedData.associatedSymptoms || '',
    ...transcriptHistory.map(t => t.text || ''),
  ]
    .join(' ')
    .toLowerCase();

  for (const keyword of urgentKeywords) {
    if (allText.includes(keyword.toLowerCase())) {
      flaggedFollowUp = `⚠️ URGENT: Patient mentioned "${keyword}". Recommend immediate professional medical evaluation.`;
      break;
    }
  }

  // Generate summary
  let summary = '';
  if (isComplete) {
    summary = `${collectedData.patientName} presented with ${collectedData.chiefComplaint} for ${
      collectedData.duration || 'an unspecified duration'
    }. Reported severity: ${collectedData.severity || 'not specified'}/10.`;
    if (collectedData.associatedSymptoms) {
      summary += ` Associated symptoms: ${collectedData.associatedSymptoms}.`;
    }
  } else if (hasComplaint) {
    summary = `Partial intake collected. Chief complaint: ${collectedData.chiefComplaint}.`;
  } else {
    summary = 'Insufficient information collected to generate summary.';
  }

  // Build information collected array
  const informationCollected = [];
  if (hasName) informationCollected.push(`Patient Name: ${collectedData.patientName}`);
  if (hasComplaint) informationCollected.push(`Chief Complaint: ${collectedData.chiefComplaint}`);
  if (collectedData.duration) informationCollected.push(`Duration: ${collectedData.duration}`);
  if (hasSeverity) informationCollected.push(`Severity: ${collectedData.severity}/10`);
  if (collectedData.associatedSymptoms) informationCollected.push(`Associated Symptoms: ${collectedData.associatedSymptoms}`);
  if (collectedData.medications) informationCollected.push(`Current Medications: ${collectedData.medications}`);
  if (collectedData.history) informationCollected.push(`Medical History: ${collectedData.history}`);

  // Create report object
  const report = {
    status: isComplete ? 'COMPLETE' : 'INCOMPLETE',
    timestamp: new Date().toISOString(),
    sessionDuration: Math.round((new Date() - new Date(sessionStartTime)) / 1000),
    
    // Patient information
    patientName: collectedData.patientName || 'Not provided',
    chiefComplaint: collectedData.chiefComplaint || 'Not provided',
    duration: collectedData.duration || 'Not provided',
    severity: collectedData.severity !== undefined ? `${collectedData.severity}/10` : 'Not provided',
    associatedSymptoms: collectedData.associatedSymptoms ? collectedData.associatedSymptoms.split(',').map(s => s.trim()) : [],
    
    // Summary and recommendations
    summary: summary,
    flaggedFollowUp: flaggedFollowUp || 'No urgent flags identified.',
    informationCollected: informationCollected,
    
    // Session info
    conversationTurns: transcriptHistory.length,
    
    // Disclaimer
    disclaimer: 'This is a preliminary intake tool, not a medical diagnosis. Always seek professional medical care for urgent concerns.',
  };

  return report;
}

export function generateTextReport(report) {
  const lines = [
    '═══════════════════════════════════════════════',
    '         PRELIMINARY HEALTH INTAKE REPORT       ',
    '═══════════════════════════════════════════════',
    '',
    `Status: ${report.status}`,
    `Generated: ${new Date(report.timestamp).toLocaleString()}`,
    `Session Duration: ${report.sessionDuration} seconds`,
    `Conversation Turns: ${report.conversationTurns}`,
    '',
    '───────────────────────────────────────────────',
    '              PATIENT INFORMATION              ',
    '───────────────────────────────────────────────',
    `Patient Name:        ${report.patientName}`,
    `Chief Complaint:     ${report.chiefComplaint}`,
    `Duration:            ${report.duration}`,
    `Severity:            ${report.severity}`,
    '',
    '───────────────────────────────────────────────',
    '            ASSOCIATED SYMPTOMS                ',
    '───────────────────────────────────────────────',
    report.associatedSymptoms.length > 0 
      ? report.associatedSymptoms.map(s => `  • ${s}`).join('\n')
      : '  No associated symptoms reported.',
    '',
    '───────────────────────────────────────────────',
    '              CLINICAL SUMMARY                 ',
    '───────────────────────────────────────────────',
    report.summary,
    '',
    '───────────────────────────────────────────────',
    '          FOLLOW-UP & RED FLAGS                ',
    '───────────────────────────────────────────────',
    report.flaggedFollowUp,
    '',
    '───────────────────────────────────────────────',
    '         INFORMATION COLLECTED                 ',
    '───────────────────────────────────────────────',
    report.informationCollected.length > 0
      ? report.informationCollected.map(i => `  • ${i}`).join('\n')
      : '  No information collected.',
    '',
    '───────────────────────────────────────────────',
    '             DISCLAIMER                        ',
    '───────────────────────────────────────────────',
    report.disclaimer,
    '',
    '═══════════════════════════════════════════════',
  ];

  return lines.join('\n');
}

export default { generateHealthReport, generateTextReport };
