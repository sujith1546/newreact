import { supabase } from './supabaseClient';

/**
 * XSS & Vulnerability Scanner for Portfolio Database Content
 * Scans projects, updates, and settings for malicious injection patterns.
 */

// Non-global /i regexes so `.test()` never mutates `lastIndex` between records.
const MALICIOUS_PATTERNS = [
  { name: 'Raw Script Tag', regex: /<script\b[^>]*>[\s\S]*?<\/script>/i, severity: 'critical' },
  { name: 'Inline Event Handler', regex: /\bon\w+\s*=\s*["'][^"']*["']/i, severity: 'high' },
  { name: 'Javascript: URI Pseudo-protocol', regex: /javascript\s*:/i, severity: 'high' },
  { name: 'Data: URI Script Execution', regex: /data\s*:\s*text\/html/i, severity: 'high' },
  { name: 'Unsafe Iframe Injection', regex: /<iframe\b[^>]*src=["'](?!https:\/\/(www\.)?(youtube\.com|vimeo\.com|github\.com))/i, severity: 'medium' },
  { name: 'Dangerous Object / Embed Tag', regex: /<(object|embed|applet)\b[^>]*>/i, severity: 'critical' },
];

export async function runXssVulnerabilityScan() {
  const vulnerabilities = [];
  let scannedRecordsCount = 0;

  try {
    const [projectsRes, updatesRes, settingsRes] = await Promise.all([
      supabase.from('projects').select('id, title, description, live_url, github_url'),
      supabase.from('updates').select('id, title, description'),
      supabase.from('site_settings').select('id, hero_headline, hero_tagline, announcement_text').eq('id', 1).maybeSingle(),
    ]);

    const errors = [projectsRes.error, updatesRes.error, settingsRes.error].filter(Boolean);
    const projects = projectsRes.data || [];
    const updates = updatesRes.data || [];
    const settings = settingsRes.data || null;

    // 1. Check Projects
    projects.forEach((p) => {
      scannedRecordsCount++;
      const fields = [
        { key: 'title', val: p.title },
        { key: 'description', val: p.description },
        { key: 'live_url', val: p.live_url },
        { key: 'github_url', val: p.github_url },
      ];
      fields.forEach((f) => {
        if (!f.val) return;
        MALICIOUS_PATTERNS.forEach((pat) => {
          if (pat.regex.test(String(f.val))) {
            vulnerabilities.push({
              source: `Projects: "${p.title}"`,
              field: f.key,
              pattern: pat.name,
              severity: pat.severity,
              recordId: p.id,
              table: 'projects',
            });
          }
        });
      });
    });

    // 2. Check Updates (table name is `updates`, not `site_updates`)
    updates.forEach((u) => {
      scannedRecordsCount++;
      const fields = [
        { key: 'title', val: u.title },
        { key: 'description', val: u.description },
      ];
      fields.forEach((f) => {
        if (!f.val) return;
        MALICIOUS_PATTERNS.forEach((pat) => {
          if (pat.regex.test(String(f.val))) {
            vulnerabilities.push({
              source: `Update: "${u.title || 'Untitled'}"`,
              field: f.key,
              pattern: pat.name,
              severity: pat.severity,
              recordId: u.id,
              table: 'updates',
            });
          }
        });
      });
    });

    // 3. Check Site Settings
    if (settings) {
      scannedRecordsCount++;
      const fields = [
        { key: 'hero_headline', val: settings.hero_headline },
        { key: 'hero_tagline', val: settings.hero_tagline },
        { key: 'announcement_text', val: settings.announcement_text },
      ];
      fields.forEach((f) => {
        if (!f.val) return;
        MALICIOUS_PATTERNS.forEach((pat) => {
          if (pat.regex.test(String(f.val))) {
            vulnerabilities.push({
              source: 'Site Settings',
              field: f.key,
              pattern: pat.name,
              severity: pat.severity,
              recordId: 1,
              table: 'site_settings',
            });
          }
        });
      });
    }

    return {
      timestamp: new Date().toISOString(),
      scannedRecordsCount,
      vulnerabilities,
      safe: vulnerabilities.length === 0 && errors.length === 0,
      error: errors.length > 0 ? errors.map((e) => e.message).join('; ') : null,
      score: vulnerabilities.length === 0 ? 100 : Math.max(20, 100 - vulnerabilities.length * 20),
    };
  } catch (err) {
    console.error('XSS scan error:', err);
    return {
      timestamp: new Date().toISOString(),
      scannedRecordsCount,
      vulnerabilities: [],
      safe: false,
      error: err?.message || 'Unable to reach Supabase for security scan',
      score: 0,
    };
  }
}
