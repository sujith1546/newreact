import {
  BarChart3, Blocks, Bot, Boxes, BrainCircuit, ChartScatter, Coffee, Code, Cog, Database, FileCode,
  Flame, GitBranch, GitPullRequest, Grid3x3, Layout, Link2, MessageSquareText, MessagesSquare,
  Puzzle, Server, Sparkles, Table2, Terminal, Users, Workflow, Zap,
} from "lucide-react";

/* First match wins. Add a line here for each new skill. */
const RULES = [
  [/python/i, Code],
  [/\bjava\b/i, Coffee],
  [/typescript|javascript|\bjs\b|\bts\b/i, FileCode],
  [/github/i, GitPullRequest],
  [/\bgit\b/i, GitBranch],
  [/sql|database|postgres|supabase|mongo|vector|pinecone|qdrant|chroma/i, Database],
  [/pandas/i, Table2],
  [/matplotlib|seaborn|plotly|visuali/i, BarChart3],
  [/pytorch|keras|torch/i, Flame],
  [/tensorflow|deep learning/i, BrainCircuit],
  [/numpy/i, Grid3x3],
  [/scikit|machine learning/i, ChartScatter],
  [/nlp|language processing/i, MessageSquareText],
  [/problem/i, Puzzle],
  [/communicat/i, MessagesSquare],
  [/team/i, Users],
  [/rust|wasm/i, Cog],
  [/llm|agent|autogen|gemini|openai|groq/i, Bot],
  [/langchain|rag/i, Link2],
  [/mlops|kubeflow|airflow|pipeline/i, Workflow],
  [/kubernetes|docker/i, Boxes],
  [/fastapi|node|express|\bapi\b/i, Server],
  [/html|css|tailwind/i, Layout],
  [/\bc\+\+|\bc\b/i, Terminal],
  [/spark/i, Zap],
  [/react|frontend/i, Blocks],
];

export const iconFor = (name) => RULES.find(([rule]) => rule.test(name))?.[1] ?? Sparkles;

/* A skill with its own picture (`image` or `icon` set to a file path or URL) uses that instead. */
export const imageFor = (raw) =>
  [raw.image, raw.icon].find((v) => typeof v === "string" && /^data:image|\.(svg|png|jpe?g|webp)(\?|$)/i.test(v));
