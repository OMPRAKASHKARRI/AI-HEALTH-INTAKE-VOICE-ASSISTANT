import React from 'react';

export function HealthReport({ report = null }) {
  if (!report) {
    return (
      <div className="health-report">
        <div className="report-empty">
          <p>📋 Report will appear here when call ends</p>
        </div>
      </div>
    );
  }

  if (!report || typeof report !== 'object') {
    return (
      <div className="health-report">
        <div className="report-empty">
          <p>⚠️ Error displaying report</p>
        </div>
      </div>
    );
  }

  const statusColor = report.status === 'COMPLETE' ? '#4caf50' : '#ff9800';

  return (
    <div className="health-report">
      <div className="report-header">
        <h3>📋 Health Intake Report</h3>
        <span className="report-status" style={{ backgroundColor: statusColor }}>
          {report.status || 'INCOMPLETE'}
        </span>
      </div>

      <div className="report-section">
        <h4>Patient Information</h4>
        <div className="report-grid">
          <div className="report-item">
            <label>Name</label>
            <div>{report.patientName || 'Not provided'}</div>
          </div>
          <div className="report-item">
            <label>Chief Complaint</label>
            <div>{report.chiefComplaint || 'Not provided'}</div>
          </div>
          <div className="report-item">
            <label>Duration</label>
            <div>{report.duration || 'Not provided'}</div>
          </div>
          <div className="report-item">
            <label>Severity</label>
            <div>{report.severity || 'Not provided'}</div>
          </div>
        </div>
      </div>

      {report.associatedSymptoms && report.associatedSymptoms.length > 0 && (
        <div className="report-section">
          <h4>Associated Symptoms</h4>
          <ul className="symptom-list">
            {report.associatedSymptoms.map((symptom, idx) => (
              <li key={idx}>• {symptom}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="report-section">
        <h4>Summary</h4>
        <p>{report.summary}</p>
      </div>

      {report.flaggedFollowUp && (
        <div className="report-section alert alert-warning">
          <h4>⚠️ Follow-up & Red Flags</h4>
          <p>{report.flaggedFollowUp}</p>
        </div>
      )}

      {report.informationCollected && report.informationCollected.length > 0 && (
        <div className="report-section">
          <h4>Information Collected</h4>
          <ul className="info-list">
            {report.informationCollected.map((info, idx) => (
              <li key={idx}>• {info}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="report-section alert alert-info">
        <p className="disclaimer">{report.disclaimer}</p>
      </div>

      <div className="report-meta">
        <small>
          Generated: {new Date(report.timestamp).toLocaleString()}
          <br />
          Turns: {report.conversationTurns} | Duration: {report.sessionDuration}s
        </small>
      </div>
    </div>
  );
}

export default HealthReport;
