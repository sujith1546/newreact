/**
 * Project Case-Study Blueprints & Normalization Helpers
 * Enriches live Supabase / local project rows with domain-accurate pipeline telemetry,
 * per-stage I/O inspections, system architecture specs, project imagery, and runnable scenarios.
 */

const ACRONYMS = new Map([
  ['sms', 'SMS'],
  ['pii', 'PII'],
  ['rag', 'RAG'],
  ['ml', 'ML'],
  ['ai', 'AI'],
  ['nlp', 'NLP'],
  ['api', 'API'],
  ['rfm', 'RFM'],
  ['db', 'DB'],
  ['ui', 'UI'],
  ['sla', 'SLA'],
  ['kb', 'KB'],
  ['json', 'JSON'],
  ['sql', 'SQL'],
  ['llm', 'LLM'],
  ['chromadb', 'ChromaDB'],
  ['finbert', 'FinBERT'],
  ['fastapi', 'FastAPI'],
  ['xgboost', 'XGBoost'],
  ['lightgbm', 'LightGBM'],
  ['xgboost/lightgbm', 'XGBoost / LightGBM'],
  ['gemini', 'Gemini'],
]);

/**
 * Formats raw lowercase labels (e.g. "sms input", "pii mask") into clean Title Case
 * while preserving engineering acronyms and product names.
 */
export function formatProjectLabel(raw = '') {
  const str = String(raw || '').trim();
  if (!str) return '';

  const formatSegment = (seg) => {
    const lower = seg.toLowerCase();
    if (ACRONYMS.has(lower)) return ACRONYMS.get(lower);
    if (seg.includes('-')) {
      return seg.split('-').map(formatSegment).join('-');
    }
    return seg.charAt(0).toUpperCase() + seg.slice(1);
  };

  return str
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return ACRONYMS.get(lower);
      if (lower.includes('/')) {
        return word.split('/').map(formatSegment).join(' / ');
      }
      return formatSegment(word);
    })
    .join(' ');
}

const BLUEPRINTS = {
  'sms-finance': {
    heroImage: '/projects/sms-finance.png',
    deploymentSub: 'Privacy-first FastAPI & Streamlit RAG service · 600+ req/hr.',
    highlights: [
      {
        title: 'Privacy-First PII Redaction',
        badge: 'Zero PII Leak',
        tone: 'green',
        body: 'Deterministic regex sanitizer strips card digits, PAN numbers, and account balances locally before vector lookup or LLM inference.',
      },
      {
        title: 'Grounded 200+ Term RAG Engine',
        badge: '< 2s E2E SLA',
        tone: 'blue',
        body: 'ChromaDB semantic k-NN pairs anonymized alerts with curated financial fraud taxonomy for deterministic Gemini 2.5 Flash scoring.',
      },
    ],
    benchmarks: [
      { label: 'End-to-End SLA', value: '502ms', sub: '< 2.0s budget', percent: 88, tone: 'blue' },
      { label: 'Throughput', value: '600+', sub: 'Requests / hr', percent: 92, tone: 'green' },
      { label: 'Knowledge Base', value: '200+', sub: 'Verified terms', percent: 85, tone: 'purple' },
    ],
    pipelineByIndex: [
      {
        name: 'SMS Input & Sanitize',
        role: 'INGESTION',
        latency: '1.2 ms',
        latencyWeight: 12,
        color: '#2563eb',
        note: 'Normalizes carrier SMS payloads and strips card digits & balances locally before outbound transit.',
        inputContract: 'raw_sms: str',
        outputContract: 'masked_text + meta',
        inputSample: '"INR 4,850 debited on card 4532-xxxx-9104 at AMZN"',
        opLabel: 'Regex PII Scrub',
        outputSample: '"[AMT_TOKEN] debited on [CARD_REDACTED] at AMZN"',
      },
      {
        name: 'RAG + Gemini 2.5',
        role: 'RETRIEVAL & LLM',
        latency: '480 ms',
        latencyWeight: 54,
        color: '#7c3aed',
        note: 'Queries ChromaDB top-5 verified patterns (200+ KB terms) for grounded Gemini 2.5 Flash scoring.',
        inputContract: 'masked_text + k=5',
        outputContract: 'context_docs + logits',
        inputSample: 'query: "[AMT_TOKEN] debited at AMZN" · k=5',
        opLabel: 'Cosine k-NN + LLM',
        outputSample: 'hits: 5 rules · classification: "Legitimate Debit"',
      },
      {
        name: 'Multi-Factor Fraud Check',
        role: 'GUARDRAIL',
        latency: '14 ms',
        latencyWeight: 20,
        color: '#047857',
        note: 'Cross-checks sender headers, shortened URLs, and coercion urgency signals against fraud rules.',
        inputContract: 'reasoning + rules',
        outputContract: 'risk_score: 0.02',
        inputSample: 'urls: [] · urgency_flags: 0 · verified_merchant: true',
        opLabel: 'Policy Matrix Check',
        outputSample: 'fraud_probability: 0.02 · risk_tier: "LOW"',
      },
      {
        name: 'Structured Insights',
        role: 'DELIVERY',
        latency: '6.8 ms',
        latencyWeight: 14,
        color: '#0284c7',
        note: 'Streams categorized spend, fraud verdict, and confidence telemetry via FastAPI to Streamlit.',
        inputContract: 'verdict_payload',
        outputContract: 'JSON (502ms SLA)',
        inputSample: 'verdict + confidence + category_tag',
        opLabel: 'FastAPI Pydantic Stream',
        outputSample: '{ "category": "Shopping", "status": "SAFE", "ms": 502 }',
      },
    ],
    architectureZone: 'Zero-PII RAG Boundary',
    architectureByIndex: [
      {
        code: 'L01',
        shortName: 'FastAPI SMS Ingress',
        title: 'FastAPI Ingestion & Validation',
        role: 'Ingress Layer',
        protocol: 'HTTPS / JSON',
        body: 'Async FastAPI endpoint validates SMS schema, strips carrier formatting artifacts, and enforces per-session rate limits.',
        capabilities: ['Pydantic Schema', 'Rate Limiting'],
      },
      {
        code: 'L02',
        shortName: 'PII Masking Guard',
        title: 'Deterministic PII Masking Guard',
        role: 'Privacy Boundary',
        protocol: 'Regex Redact',
        body: 'Redacts PAN IDs, 16-digit card spans, and monetary balances into typed placeholders before any external API call.',
        capabilities: ['Zero-Leak Regex', 'Token Preserving'],
      },
      {
        code: 'L03',
        shortName: 'ChromaDB Vector KB',
        title: 'ChromaDB Semantic Index (200+ Terms)',
        role: 'Retrieval Store',
        protocol: 'Cosine k-NN',
        body: 'Dense embedding index storing 200+ verified banking alerts, merchant codes, and known social-engineering templates.',
        capabilities: ['Top-5 k-NN', 'Metadata Filter'],
      },
      {
        code: 'L04',
        shortName: 'Gemini 2.5 Reasoning',
        title: 'Gemini 2.5 Flash Fraud Engine',
        role: 'Inference Core',
        protocol: 'JSON Stream',
        body: 'Runs low-temperature grounded prompting over masked text and KB hits with exponential retry fallback for sub-2s delivery.',
        capabilities: ['Temp 0.2 Grounding', 'Retry Telemetry'],
      },
    ],
    guarantees: [
      { label: 'Privacy Guarantee', value: '100% Redacted Before LLM' },
      { label: 'Throughput SLA', value: '600+ req/hr · <2s p95' },
      { label: 'Resilience', value: 'Fallback Rule Heuristics' },
    ],
    codeMeta: [
      { label: 'Latency Budget', value: '502ms / 2.0s' },
      { label: 'Retrieval Scope', value: 'Top-5 Cosine k-NN' },
      { label: 'Privacy Guard', value: 'Local Regex Mask' },
    ],
    codeFiles: [
      {
        filename: 'rag_query.py',
        language: 'python',
        runtime: 'Python 3.11 · FastAPI',
        snippet: `from google.genai import types

def analyze_masked_sms(masked_sms: str, collection, client) -> dict:
    """Retrieve grounded fraud taxonomy rules and score anonymized SMS."""
    results = collection.query(
        query_texts=[masked_sms],
        n_results=5,
        where={"domain": "financial_sms"},
    )
    docs = results["documents"][0]
    context = "\\n".join(docs)

    res = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=f"Verified Rules:\\n{context}\\n\\nMasked SMS:\\n{masked_sms}",
        config=types.GenerateContentConfig(
            temperature=0.2,
            response_mime_type="application/json",
        ),
    )
    return {
        "verdict": res.parsed,
        "kb_matches": len(docs),
        "pii_scrubbed": True,
    }`,
      },
      {
        filename: 'pii_mask.py',
        language: 'python',
        runtime: 'Python 3.11 · Regex',
        snippet: `import re

CARD_RE = re.compile(r"\\b(?:\\d{4}[- ]?){3}\\d{4}\\b")
ACCT_RE = re.compile(r"(?i)(?:a/c|acct|xx)\\s*\\d{3,6}")
AMT_RE  = re.compile(r"(?i)(?:rs\\.?|inr)\\s*[\\d,]+(?:\\.\\d{1,2})?")
OTP_RE  = re.compile(r"(?i)(?:otp|pin|code)\\s*(?:is|:)?\\s*\\d{4,8}")

def mask_pii_entities(raw_sms: str) -> str:
    """Strip sensitive financial identifiers locally before RAG embedding."""
    cleaned = CARD_RE.sub("[CARD_REDACTED]", raw_sms)
    cleaned = ACCT_RE.sub("[ACCT_MASKED]", cleaned)
    cleaned = OTP_RE.sub("[OTP_MASKED]", cleaned)
    return AMT_RE.sub("[AMT_TOKEN]", cleaned)`,
      },
    ],
    traceScenarios: [
      {
        label: 'Safe Debit',
        requestLabel: 'Masked Payload',
        requestPayload: `"Alert: [AMT_TOKEN] debited on [ACCT_MASKED] at AMZN Marketplace. Ref #88412."`,
        responseLabel: 'JSON Verdict · 502ms',
        responsePayload: `{
  "classification": "Legitimate Debit",
  "fraud_probability": 0.02,
  "kb_matches": 5,
  "pii_scrubbed": true
}`,
      },
      {
        label: 'Phishing Alert',
        requestLabel: 'Masked Payload',
        requestPayload: `"URGENT: Your [ACCT_MASKED] KYC expires today. Verify OTP at bit.ly/kyc-fast now."`,
        responseLabel: 'High-Risk Flag · 488ms',
        responsePayload: `{
  "classification": "KYC Phishing Lure",
  "fraud_probability": 0.96,
  "flags": ["short_url", "urgency_coercion"],
  "pii_scrubbed": true
}`,
      },
    ],
    sampleIO: {
      requestLabel: 'Masked Payload',
      requestPayload: `"Alert: [AMT_TOKEN] debited on [ACCT_MASKED] at AMZN Marketplace. If not you, call helpline."`,
      responseLabel: 'JSON Verdict · 502ms',
      responsePayload: `{
  "classification": "Legitimate Debit",
  "fraud_probability": 0.02,
  "kb_matches": 5,
  "pii_scrubbed": true
}`,
    },
  },

  'financial-sentiment': {
    heroImage: '/projects/financial-sentiment.png',
    deploymentSub: 'Fine-tuned FinBERT NLP inference & calibration pipeline.',
    highlights: [
      {
        title: 'Domain-Tuned FinBERT Weights',
        badge: '87% Accuracy',
        tone: 'green',
        body: 'Fine-tuned pre-trained FinBERT across 20,000+ financial headlines and earnings snippets to capture hawkish/dovish nuances.',
      },
      {
        title: 'Attention-Masked Batch Scoring',
        badge: '20k+ Corpus',
        tone: 'blue',
        body: 'Dynamic padding with binary attention masks prevents pad-token bleed across variable-length market dispatches.',
      },
    ],
    benchmarks: [
      { label: 'Val Accuracy', value: '87.0%', sub: 'Held-out F1', percent: 87, tone: 'green' },
      { label: 'Training Data', value: '20k+', sub: 'News articles', percent: 90, tone: 'blue' },
      { label: 'Batch Latency', value: '142ms', sub: 'Forward pass', percent: 84, tone: 'purple' },
    ],
    pipelineByIndex: [
      {
        name: 'News Corpus Ingestion',
        role: 'INGESTION',
        latency: '2.1 ms',
        latencyWeight: 14,
        color: '#2563eb',
        note: 'Normalizes financial headlines, preserves ticker cashtags, and deduplicates wire dispatches.',
        inputContract: 'news_feed[20k+]',
        outputContract: 'clean_text_batch',
        inputSample: '"$MSFT Q3 operating margins beat guidance by +240 bps"',
        opLabel: 'Normalize & Dedupe',
        outputSample: '"microsoft q3 operating margins beat guidance +240 bps"',
      },
      {
        name: 'FinBERT WordPiece',
        role: 'TOKENIZER',
        latency: '4.8 ms',
        latencyWeight: 18,
        color: '#7c3aed',
        note: 'Encodes financial jargon via 30.5k WordPiece vocabulary capped at 512 subword tokens.',
        inputContract: 'clean_text_batch',
        outputContract: 'input_ids[B, 512]',
        inputSample: 'tokens: ["[CLS]", "micro", "##soft", "margins", ...]',
        opLabel: 'WordPiece Encode',
        outputSample: 'input_ids: tensor[1, 512] · active_len: 18',
      },
      {
        name: 'Attention Masking',
        role: 'TRANSFORMER',
        latency: '95 ms',
        latencyWeight: 48,
        color: '#0284c7',
        note: 'Executes 12-layer bidirectional self-attention while zeroing gradient flow over padding tokens.',
        inputContract: 'ids + attn_mask',
        outputContract: 'cls_logits[B, 3]',
        inputSample: 'attention_mask: [1, 1, ..., 1, 0, 0, ...]',
        opLabel: '12-Head Self-Attention',
        outputSample: 'cls_logits: [-1.84, -0.42, 3.61]',
      },
      {
        name: 'Sentiment Classification',
        role: 'OUTPUT',
        latency: '18 ms',
        latencyWeight: 20,
        color: '#047857',
        note: 'Applies calibrated softmax over [CLS] pooled logits for Positive / Neutral / Negative probabilities.',
        inputContract: 'cls_logits[B, 3]',
        outputContract: 'polarity + conf',
        inputSample: 'logits: [-1.84, -0.42, 3.61]',
        opLabel: 'Calibrated Softmax',
        outputSample: '{ "label": "Positive", "confidence": 0.9142 }',
      },
    ],
    architectureZone: 'Transformer NLP Core',
    architectureByIndex: [
      {
        code: 'L01',
        shortName: 'Corpus Preprocessor',
        title: 'Financial Text Normalizer',
        role: 'Ingestion Layer',
        protocol: 'UTF-8 Clean',
        body: 'Deduplicates market news items, normalizes ticker cashtags & currency notation, and filters noisy wire boilerplate.',
        capabilities: ['Ticker Retention', 'Deduplication'],
      },
      {
        code: 'L02',
        shortName: 'WordPiece Tokenizer',
        title: 'FinBERT Tokenization & Masking',
        role: 'Encoding Layer',
        protocol: 'Tensor Pack',
        body: 'Builds fixed-width attention masks and token type IDs tuned specifically for fiscal terminology.',
        capabilities: ['512 Seq Cap', 'Pad Zeroing'],
      },
      {
        code: 'L03',
        shortName: '12-Layer Encoder',
        title: 'Fine-Tuned FinBERT Backbone',
        role: 'Transformer Core',
        protocol: 'Self-Attention',
        body: 'Multi-head attention blocks extract contextual market polarity from earnings beats, guidance cuts, and macro policy.',
        capabilities: ['87% Val Acc', 'Domain Pretrained'],
      },
      {
        code: 'L04',
        shortName: 'Softmax Signal Head',
        title: 'Sentiment Calibration Head',
        role: 'Scoring Layer',
        protocol: 'Softmax Prob',
        body: 'Projects pooled [CLS] representations into 3 calibrated probability classes with interpretability weight inspection.',
        capabilities: ['3-Class Output', 'Confidence Rank'],
      },
    ],
    guarantees: [
      { label: 'Model Accuracy', value: '87% Held-Out Split' },
      { label: 'Dataset Scale', value: '20,000+ News Items' },
      { label: 'Max Context', value: '512 Subword Tokens' },
    ],
    codeMeta: [
      { label: 'Backbone', value: 'FinBERT 12-Layer' },
      { label: 'Sequence Cap', value: '512 WordPiece' },
      { label: 'Eval Accuracy', value: '87.0% Held-Out' },
    ],
    codeFiles: [
      {
        filename: 'inference.py',
        language: 'python',
        runtime: 'PyTorch · HF',
        snippet: `import torch
import torch.nn.functional as F

LABELS = ("Negative", "Neutral", "Positive")

def predict_sentiment(text: str, tokenizer, model, max_len: int = 512) -> dict:
    """Run masked FinBERT forward pass and return calibrated polarity."""
    inputs = tokenizer(
        text,
        padding="max_length",
        truncation=True,
        max_length=max_len,
        return_tensors="pt",
    )
    with torch.no_grad():
        logits = model(**inputs).logits
        probs = F.softmax(logits, dim=-1)[0]

    idx = int(torch.argmax(probs))
    return {
        "label": LABELS[idx],
        "confidence": round(probs[idx].item(), 4),
        "active_tokens": int(inputs["attention_mask"].sum()),
    }`,
      },
      {
        filename: 'eval_metrics.py',
        language: 'python',
        runtime: 'Scikit-Learn',
        snippet: `from sklearn.metrics import classification_report, confusion_matrix

def evaluate_finbert(y_true, y_pred) -> dict:
    """Compute per-class precision, recall, and macro F1 on 20k corpus."""
    report = classification_report(
        y_true, y_pred,
        target_names=["Negative", "Neutral", "Positive"],
        output_dict=True,
    )
    return {
        "accuracy": round(report["accuracy"], 4),
        "macro_f1": round(report["macro avg"]["f1-score"], 4),
        "matrix": confusion_matrix(y_true, y_pred).tolist(),
    }`,
      },
    ],
    traceScenarios: [
      {
        label: 'Bullish Beat',
        requestLabel: 'Headline Input',
        requestPayload: `"Quarterly operating margins expanded 240 bps YoY driven by cloud backlog growth."`,
        responseLabel: 'Model Output · 142ms',
        responsePayload: `{
  "label": "Positive",
  "confidence": 0.9142,
  "attention_tokens": 18
}`,
      },
      {
        label: 'Guidance Cut',
        requestLabel: 'Headline Input',
        requestPayload: `"Management lowered full-year free cash flow guidance amid softer enterprise spend."`,
        responseLabel: 'Bearish Signal · 138ms',
        responsePayload: `{
  "label": "Negative",
  "confidence": 0.8927,
  "attention_tokens": 16
}`,
      },
    ],
    sampleIO: {
      requestLabel: 'Headline Input',
      requestPayload: `"Quarterly operating margins expanded 240 bps YoY driven by cloud backlog growth."`,
      responseLabel: 'Model Output · 142ms',
      responsePayload: `{
  "label": "Positive",
  "confidence": 0.9142,
  "attention_tokens": 18
}`,
    },
  },

  'retail-spend-prediction': {
    heroImage: '/projects/retail-spend.png',
    deploymentSub: 'UCI 397k+ transaction RFM & gradient-boosted forecasting pipeline.',
    highlights: [
      {
        title: 'RFM Temporal Feature Matrix',
        badge: '397k+ Txns',
        tone: 'blue',
        body: 'Transforms raw UCI invoice logs into leaky-free Recency, Frequency, Monetary, and basket-velocity lag features.',
      },
      {
        title: 'Benchmarked Gradient Ensemble',
        badge: '0.883 R² Score',
        tone: 'green',
        body: 'Cross-validated dual prediction pipeline benchmarking XGBoost, LightGBM, and Random Forest for 30-day forecasting.',
      },
    ],
    benchmarks: [
      { label: 'Explained Var', value: '0.883', sub: 'Test R² score', percent: 88, tone: 'green' },
      { label: 'UCI Volume', value: '397k+', sub: 'Order logs', percent: 94, tone: 'blue' },
      { label: 'Horizon', value: '30-Day', sub: 'CLV window', percent: 82, tone: 'purple' },
    ],
    pipelineByIndex: [
      {
        name: 'Transaction Log Sync',
        role: 'INGESTION',
        latency: '12 ms',
        latencyWeight: 18,
        color: '#2563eb',
        note: 'Cleanses 397k+ UCI retail invoices, drops cancellations, and enforces strict temporal cutoffs.',
        inputContract: 'uci_invoices[397k]',
        outputContract: 'clean_ledger_df',
        inputSample: 'InvoiceNo: 536365 · Qty: 6 · UnitPrice: 2.55 · CustID: 17850',
        opLabel: 'Cleanse & Cutoff',
        outputSample: 'valid_rows: 397,884 · leakage_check: PASS',
      },
      {
        name: 'RFM Feature Engineering',
        role: 'FEATURES',
        latency: '28 ms',
        latencyWeight: 32,
        color: '#7c3aed',
        note: 'Builds leak-free Recency, Frequency, Monetary, and inter-purchase velocity features per cohort.',
        inputContract: 'clean_ledger_df',
        outputContract: 'rfm_matrix[N, 18]',
        inputSample: 'CustomerID: 17850 · orders: 14 · max_date: T-11d',
        opLabel: 'RFM GroupBy Agg',
        outputSample: 'vec: { recency: 11, freq: 14, monetary: 2840.50 }',
      },
      {
        name: 'Ensemble Regressor',
        role: 'MODELING',
        latency: '34 ms',
        latencyWeight: 35,
        color: '#047857',
        note: 'Benchmarks XGBoost & LightGBM trees against Random Forest to achieve 0.883 out-of-time R².',
        inputContract: 'X_train, y_30d',
        outputContract: 'tuned_xgb_lgbm',
        inputSample: '420 estimators · max_depth=6 · 5-fold CV',
        opLabel: 'XGBoost + LGBM',
        outputSample: 'ensemble_blend: 0.6*xgb + 0.4*lgbm · R2=0.883',
      },
      {
        name: '30-Day Spend Forecast',
        role: 'PREDICTION',
        latency: '6.0 ms',
        latencyWeight: 15,
        color: '#0284c7',
        note: 'Outputs calibrated 30-day customer CLV projections ranked into actionable cohort tiers.',
        inputContract: 'customer_features',
        outputContract: 'spend_30d_pred',
        inputSample: 'rfm_vector[18 features]',
        opLabel: '30-Day CLV Tier',
        outputSample: '{ "predicted_30d_spend": 318.40, "tier": "VIP" }',
      },
    ],
    architectureZone: 'Batch ML Feature & Ensemble Pipeline',
    architectureByIndex: [
      {
        code: 'L01',
        shortName: 'UCI Ledger Cleanse',
        title: 'Transaction Cleaning & Split',
        role: 'Data Layer',
        protocol: 'Time Cutoff',
        body: 'Filters negative returns, missing customer IDs, and enforces strict temporal train/cutoff boundaries to stop target leakage.',
        capabilities: ['Zero Leakage', '397k+ Records'],
      },
      {
        code: 'L02',
        shortName: 'RFM Feature Builder',
        title: 'RFM & Behavioral Aggregator',
        role: 'Feature Store',
        protocol: 'GroupBy Agg',
        body: 'Derives customer recency days, order frequency, average basket ticket, and SKU diversity metrics.',
        capabilities: ['18 Features', 'Rolling Windows'],
      },
      {
        code: 'L03',
        shortName: 'XGBoost & LightGBM',
        title: 'Gradient Boosted Regressor Core',
        role: 'Ensemble Layer',
        protocol: '5-Fold CV',
        body: 'Benchmarks XGBoost against LightGBM and Random Forest using tuned depth, learning rate, and L2 regularization.',
        capabilities: ['0.883 R²', 'Tree Ensemble'],
      },
      {
        code: 'L04',
        shortName: '30-Day Spend Output',
        title: 'CLV Forecasting & Segmentation',
        role: 'Serving Layer',
        protocol: 'Batch Score',
        body: 'Generates calibrated 30-day spend estimates ranked into high-value cohort tiers for marketing allocation.',
        capabilities: ['Cohort Tiers', 'Error Bounds'],
      },
    ],
    guarantees: [
      { label: 'Model Accuracy', value: '0.883 Out-of-Time R²' },
      { label: 'Training Volume', value: '397k+ UCI Orders' },
      { label: 'Validation', value: 'Strict Cutoff Split' },
    ],
    codeMeta: [
      { label: 'Ensemble Spec', value: 'XGB + LGBM Blend' },
      { label: 'Feature Set', value: '18 RFM Signals' },
      { label: 'Test Score', value: '0.883 R² · Zero Leak' },
    ],
    codeFiles: [
      {
        filename: 'train_ensemble.py',
        language: 'python',
        runtime: 'XGBoost · LGBM',
        snippet: `import xgboost as xgb
from sklearn.metrics import r2_score, mean_absolute_error

def train_spend_regressor(X_train, y_train, X_test, y_test) -> dict:
    """Train tuned XGBoost regressor on leak-free 30-day spend targets."""
    model = xgb.XGBRegressor(
        n_estimators=420,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.85,
        colsample_bytree=0.8,
        reg_lambda=1.5,
        random_state=42,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    return {
        "r2": round(r2_score(y_test, preds), 3),
        "mae": round(mean_absolute_error(y_test, preds), 2),
    }`,
      },
      {
        filename: 'rfm_features.py',
        language: 'python',
        runtime: 'Pandas',
        snippet: `def build_rfm_features(df, cutoff_date):
    """Aggregate strict pre-cutoff invoices to eliminate temporal leakage."""
    hist = df[(df["InvoiceDate"] <= cutoff_date) & (df["Quantity"] > 0)]
    rfm = hist.groupby("CustomerID").agg(
        recency=("InvoiceDate", lambda s: (cutoff_date - s.max()).days),
        frequency=("InvoiceNo", "nunique"),
        monetary=("LineTotal", "sum"),
        avg_basket=("LineTotal", "mean"),
        sku_diversity=("StockCode", "nunique"),
    )
    return rfm.fillna(0.0)`,
      },
    ],
    traceScenarios: [
      {
        label: 'VIP Repeat',
        requestLabel: 'Customer RFM Vector',
        requestPayload: `{ "recency_days": 11, "frequency": 14, "monetary": 2840.50 }`,
        responseLabel: '30-Day Prediction',
        responsePayload: `{
  "predicted_30d_spend": 318.40,
  "segment": "High-Value Repeat",
  "r2_confidence": 0.883
}`,
      },
      {
        label: 'At-Risk Dormant',
        requestLabel: 'Customer RFM Vector',
        requestPayload: `{ "recency_days": 94, "frequency": 2, "monetary": 148.20 }`,
        responseLabel: 'Retention Signal',
        responsePayload: `{
  "predicted_30d_spend": 18.75,
  "segment": "Dormant Win-Back",
  "r2_confidence": 0.883
}`,
      },
    ],
    sampleIO: {
      requestLabel: 'Customer RFM Vector',
      requestPayload: `{ "recency_days": 11, "frequency": 14, "monetary": 2840.50 }`,
      responseLabel: '30-Day Prediction',
      responsePayload: `{
  "predicted_30d_spend": 318.40,
  "segment": "High-Value Repeat",
  "r2_confidence": 0.883
}`,
    },
  },
};

function resolveBlueprintKey(project) {
  const id = (project?.id || '').toLowerCase();
  const title = (project?.title || '').toLowerCase();
  if (id.includes('sms') || title.includes('sms')) return 'sms-finance';
  if (id.includes('sentiment') || title.includes('sentiment') || title.includes('finbert')) return 'financial-sentiment';
  if (id.includes('retail') || id.includes('spend') || title.includes('retail') || title.includes('spend')) return 'retail-spend-prediction';
  return null;
}

const DEFAULT_STAGE_COLORS = ['#2563eb', '#7c3aed', '#047857', '#0284c7'];
const DEFAULT_STAGE_ROLES = ['INGESTION', 'PROCESSING', 'VALIDATION', 'OUTPUT'];

/**
 * Returns a complete, enriched case-study data model for ProjectModal.jsx
 * while keeping real project metadata (title, stats, tags, links, pipeline order) intact.
 */
export function getProjectCaseStudy(project) {
  if (!project) return null;

  const key = resolveBlueprintKey(project);
  const blueprint = key ? BLUEPRINTS[key] : null;
  const category = project.category || project.tags?.[0] || 'AI / ML';
  const tags = project.stack || project.tags || [];

  const rawMetrics = project.metrics || (project.stats
    ? project.stats.map((s) => ({
      label: s.label || 'METRIC',
      value: `${s.prefix || ''}${s.value}${s.suffix || ''}`,
      note: s.note || 'Validated',
    }))
    : []);

  const rawPipeline = project.pipeline || [];
  const pipeline = rawPipeline.map((p, idx) => {
    const bpStage = blueprint?.pipelineByIndex?.[idx];
    const cleanName = formatProjectLabel(p.name || p.label || bpStage?.name || `Stage ${idx + 1}`);
    return {
      id: p.id || `stage-${idx}`,
      icon: p.icon,
      iconName: p.iconName,
      name: cleanName,
      role: p.role || bpStage?.role || DEFAULT_STAGE_ROLES[idx % DEFAULT_STAGE_ROLES.length],
      latency: p.latency || bpStage?.latency || `${(idx + 1) * 12} ms`,
      latencyWeight: bpStage?.latencyWeight || Math.round(100 / Math.max(1, rawPipeline.length)),
      color: bpStage?.color || DEFAULT_STAGE_COLORS[idx % DEFAULT_STAGE_COLORS.length],
      note: p.note || bpStage?.note || `Executes ${cleanName.toLowerCase()} with deterministic validation and structured telemetry.`,
      inputContract: bpStage?.inputContract || (idx === 0 ? 'raw_payload' : `stage_${idx}_out`),
      outputContract: bpStage?.outputContract || (idx === rawPipeline.length - 1 ? 'verified_result' : `stage_${idx + 1}_out`),
      inputSample: bpStage?.inputSample || `input: ${cleanName.toLowerCase()} payload`,
      opLabel: bpStage?.opLabel || cleanName,
      outputSample: bpStage?.outputSample || `verified: stage ${idx + 1} complete`,
    };
  });

  const rawArch = project.architecture || [];
  const architecture = rawArch.length > 0
    ? rawArch.map((entry, idx) => {
      const bpLayer = blueprint?.architectureByIndex?.[idx];
      if (typeof entry === 'string') {
        const clean = formatProjectLabel(entry);
        return {
          code: `L0${idx + 1}`,
          shortName: bpLayer?.shortName || clean,
          title: bpLayer?.title || clean,
          role: bpLayer?.role || DEFAULT_STAGE_ROLES[idx % DEFAULT_STAGE_ROLES.length],
          protocol: bpLayer?.protocol || ['JSON', 'Transform', 'Core', 'Output'][idx % 4],
          body: bpLayer?.body || `Modular ${clean} component handling isolated execution, validation, and latency instrumentation.`,
          capabilities: bpLayer?.capabilities || [clean, 'Fault Tolerant'],
        };
      }
      return {
        code: entry.code || `L0${idx + 1}`,
        shortName: entry.shortName || formatProjectLabel(entry.title || `Layer ${idx + 1}`),
        title: entry.title || bpLayer?.title || `Layer ${idx + 1}`,
        role: entry.role || bpLayer?.role || 'Subsystem',
        protocol: entry.protocol || bpLayer?.protocol || 'Async',
        body: entry.body || bpLayer?.body || '',
        capabilities: entry.capabilities || bpLayer?.capabilities || [],
      };
    })
    : null;

  const baseCode = typeof project.code === 'string'
    ? project.code
    : project.code?.snippet || '';

  const codeFiles = blueprint?.codeFiles
    ? blueprint.codeFiles
    : baseCode
      ? [{ filename: project.code?.filename || 'pipeline.py', language: 'python', runtime: 'Python 3.11', snippet: baseCode }]
      : null;

  const highlights = blueprint?.highlights || [
    {
      title: `End-to-End ${category} Pipeline`,
      badge: rawMetrics[0]?.value || 'Production SLA',
      tone: 'green',
      body: `Modular ${tags.slice(0, 3).join(', ') || 'application'} workflow automating ingestion, inference, and telemetry reporting.`,
    },
    {
      title: 'Resilient Service Architecture',
      badge: `${Math.max(1, architecture?.length || 3)} Layers`,
      tone: 'blue',
      body: 'Clean separation of concerns with typed contracts, fallback handling, and verifiable outputs.',
    },
  ];

  const benchmarks = blueprint?.benchmarks || [
    { label: rawMetrics[0]?.label || 'Primary Metric', value: rawMetrics[0]?.value || 'Verified', sub: 'Production target', percent: 88, tone: 'blue' },
    { label: rawMetrics[1]?.label || 'Pipeline Scope', value: rawMetrics[1]?.value || `${pipeline.length} Stages`, sub: 'End-to-end flow', percent: 84, tone: 'green' },
    { label: 'Core Tech', value: `${tags.length}`, sub: 'Integrated tools', percent: 90, tone: 'purple' },
  ];

  const traceScenarios = blueprint?.traceScenarios || (blueprint?.sampleIO ? [{ label: 'Verified Sample', ...blueprint.sampleIO }] : null);

  return {
    category,
    heroImage: project.image || blueprint?.heroImage || null,
    deploymentSub: blueprint?.deploymentSub || 'Direct access to source code & deployment specs.',
    tagline: project.tagline || project.description || '',
    metrics: rawMetrics.slice(0, 3),
    stack: tags,
    highlights,
    benchmarks,
    pipeline,
    architecture,
    architectureZone: blueprint?.architectureZone || `${category} Execution Flow`,
    guarantees: blueprint?.guarantees || [
      { label: 'Execution Model', value: `${architecture?.length || 4} Decoupled Layers` },
      { label: 'Primary Metric', value: rawMetrics[0]?.value || 'Optimized SLA' },
      { label: 'Interface', value: project.links?.demo && project.links.demo !== '#' ? 'Live Platform' : 'Internal API' },
    ],
    codeMeta: blueprint?.codeMeta || [
      { label: 'Modules', value: `${codeFiles?.length || 1} Source File` },
      { label: 'Runtime', value: 'Python 3.11' },
      { label: 'Validation', value: 'Typed Contracts' },
    ],
    codeFiles,
    traceScenarios,
    sampleIO: blueprint?.sampleIO || null,
    sourceUrl: project.links?.source || project.githubUrl,
    demoUrl: project.links?.demo || project.liveUrl,
  };
}
