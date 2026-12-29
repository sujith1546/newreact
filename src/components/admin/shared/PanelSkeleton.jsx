import React from 'react';

export default function PanelSkeleton() {
  return (
    <div className="ac-page" aria-busy="true" aria-label="Loading panel">
      <div className="ac-bar">
        <div className="ac-skel" style={{ width: 220, height: 18, borderRadius: 6 }} />
        <div style={{ display: 'flex', gap: 6 }}>
          <div className="ac-skel" style={{ width: 88, height: 28, borderRadius: 7 }} />
          <div className="ac-skel" style={{ width: 72, height: 28, borderRadius: 7 }} />
        </div>
      </div>

      <div className="ac-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="ac-kpi" style={{ gap: 8 }}>
            <div className="ac-skel" style={{ width: '58%', height: 10, borderRadius: 4 }} />
            <div className="ac-skel" style={{ width: '40%', height: 20, borderRadius: 5 }} />
          </div>
        ))}
      </div>

      <div className="ac-grid-2">
        {[0, 1].map((i) => (
          <div key={i} className="ac-card" style={{ minHeight: 168 }}>
            <div className="ac-card-head">
              <div className="ac-skel" style={{ width: 120, height: 12, borderRadius: 4 }} />
            </div>
            <div className="ac-card-body" style={{ gap: 10 }}>
              <div className="ac-skel" style={{ width: '92%', height: 14, borderRadius: 4 }} />
              <div className="ac-skel" style={{ width: '78%', height: 14, borderRadius: 4 }} />
              <div className="ac-skel" style={{ width: '85%', height: 14, borderRadius: 4 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
