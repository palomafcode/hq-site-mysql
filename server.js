// server.js (ESM)
import express from "express";
import bcrypt from "bcryptjs";

import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";


dotenv.config();
console.log("Iniciando servidor HQ...");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// --------------------- Middlewares ---------------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // <--- ADICIONA ISSO

// estáticos
app.use(express.static(path.join(__dirname, "public")));
app.use("/hq", express.static(path.join(__dirname, "public", "hq")));
app.use("/banners", express.static(path.join(__dirname, "public", "banners")));
app.use("/css", express.static(path.join(__dirname, "public", "css")));


// --------------------- Middlewares ---------------------
// depois dos static / json / urlencoded
app.use((req, res, next) => {
  // se ninguém definiu, deixa como null
  if (typeof res.locals.mensagemErro === "undefined") {
    res.locals.mensagemErro = null;
  }
  next();
});

app.get("/ping", (req, res) => {
  res.send("pong");
});

// estáticos

app.use("/hq", express.static(path.join(__dirname, "public", "hq")));
app.use("/banners", express.static(path.join(__dirname, "public", "banners")));
app.use("/css", express.static(path.join(__dirname, "public", "css")));

// --------------------- DB Pool -------------------------
let pool = null;

async function initDB() {
  try {
    pool = await mysql.createPool({
      host: process.env.DB_HOST || "127.0.0.1",
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME || "hq_portal",
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      connectionLimit: 5,
      timezone: "Z",
    });
    await pool.query("SELECT 1");
    console.log("[DB] conectado");
  } catch (err) {
    console.warn("[DB] sem conexão, usando dados mock. Motivo:", err.message);
    pool = null;
  }
}
await initDB();

// --------------------- Helpers -------------------------
function pub(pathOrUrl, fallback) {
  if (!pathOrUrl) return fallback || "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return pathOrUrl.startsWith("/") ? pathOrUrl : "/" + pathOrUrl;
}

async function getUserByEmail(email) {
  if (!pool) return null;
  const [rows] = await pool.query("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
  return rows[0] || null;
}

// --------------------- Mocks (fallback) ----------------
const MOCK_HIGHLIGHTS = [
  { title: "HQ 03 – O Retorno", image_url: "/banners/banners.jpg", href: "/hq/retorno" },
  { title: "HQ 02 – A Batalha", image_url: "/hq/hq01.jpg", href: "/hq/batalha" },
  { title: "HQ 01 – Origem", image_url: "/hq/hq02.jpg", href: "/hq/origem" },
  { title: "HQ 04 – Empregada", image_url: "/hq/hq03.jpg", href: "/hq/empregada" },
];

const MOCK_CATEGORIES = [
  { name: "Amadoras", href: "/c/amadoras" },
  { name: "Animadas", href: "/c/animadas" },
  { name: "Cartoons", href: "/c/cartoons" },
  { name: "Paródias", href: "/c/parodias" },
  { name: "Quadrinhos", href: "/c/quadrinhos" },
  { name: "Temáticas", href: "/c/tematicas" },
  { name: "Variadas", href: "/c/variadas" },
];

const MOCK_ATTRACTIONS = [
  {
    name: "Família X",
    title: "Família X",
    image_url: "/hq/casal.jpg",
    color: "#18a51b",
    desc: "Quadrinhos seriados divertidos.",
    meta: "100 itens",
    href: "/atracoes/casal",
  },
  {
    name: "Animação Y",
    title: "Animação Y",
    image_url: "/hq/festa.jpg",
    color: "#7b2ff7",
    desc: "Desenhos em alta definição.",
    meta: "28 itens",
    href: "/atracoes/pijama",
  },
  {
    name: "Paródia Z",
    title: "Paródia Z",
    image_url: "/hq/mama.jpg",
    color: "#ef3b2d",
    desc: "Inspiração de clássicos.",
    meta: "60 itens",
    href: "/atracoes/vizinhanca",
  },
  {
    name: "Atração 10: As 4 Sacanas",
    title: "Atração 10: As 4 Sacanas",
    image_url: "/hq/nerd.jpg",
    color: "#ff7a00",
    desc: "Escolha seu caminho.",
    meta: "10 itens",
    href: "/atracoes/balada",
  },
  {
    name: "Atração 10: As 4 Sacanas",
    title: "Atração 10: As 4 Sacanas",
    image_url: "/hq/nerd.jpg",
    color: "#ff7a00",
    desc: "Escolha seu caminho.",
    meta: "10 itens",
    href: "/atracoes/balada",
  },
  {
    name: "Atração 10: As 4 Sacanas",
    title: "Atração 10: As 4 Sacanas",
    image_url: "/hq/nerd.jpg",
    color: "#ff7a00",
    desc: "Escolha seu caminho.",
    meta: "10 itens",
    href: "/atracoes/balada",
  },
];

// --------------------- Data fetchers -------------------
async function fetchHighlights() {
  // quando tiver tabela, troque pelos SELECTs reais
  return MOCK_HIGHLIGHTS;
}

async function fetchAttractions() {
  if (!pool) return MOCK_ATTRACTIONS;
  try {
    const [rows] = await pool.query(`
      SELECT id, name, title, logo_url, image_url, color, \`desc\`, meta, href
      FROM attractions
      ORDER BY id DESC
      LIMIT 12
    `);
    return rows.length ? rows : MOCK_ATTRACTIONS;
  } catch {
    return MOCK_ATTRACTIONS;
  }
}

async function fetchDownloads() {
  if (!pool) {
    return [
      { id: 1, title: "HQ 03 – O Retorno", href: "/download/1", image_url: "/hq/hq01.jpg" },
      { id: 2, title: "HQ 02 – A Batalha", href: "/download/2", image_url: "/hq/hq02.jpg" },
      { id: 3, title: "HQ 01 – Origem", href: "/download/3", image_url: "/hq/hq03.jpg" },
      { id: 4, title: "HQ 04 – Empregada", href: "/download/4", image_url: "/hq/hq04.jpg" },
      { id: 5, title: "HQ 05 – Hentai", href: "/download/5", image_url: "/hq/hq05.jpg" },
      { id: 6, title: "HQ 06 – Cartoons", href: "/download/6", image_url: "/hq/hq06.jpg" },
    ];
  }
  try {
    const [rows] = await pool.query(`
      SELECT id, title,
             COALESCE(href, CONCAT('/download/', id)) AS href,
             COALESCE(image_url, '/img/placeholder-4x3.jpg') AS image_url
      FROM downloads
      ORDER BY id DESC
      LIMIT 24
    `);
    return rows;
  } catch {
    return [];
  }
}

// --------------------- API Usuários --------------------
app.post("/api/users", async (req, res) => {
  try {
    const { name, email, cpf, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "Dados incompletos" });
    if (!pool) return res.status(500).json({ error: "DB indisponível" });

    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (name, email, cpf, password_hash) VALUES (?, ?, ?, ?)",
      [name, email, cpf || null, hash]
    );
    return res.status(201).json({ ok: true });
  } catch (err) {
    if (String(err.message).includes("Duplicate")) {
      return res.status(409).json({ error: "E-mail já cadastrado" });
    }
    console.error(err);
    return res.status(500).json({ error: "Falha ao criar usuário" });
  }
});

app.get("/api/users", async (_req, res) => {
  if (!pool) return res.status(500).json({ error: "DB indisponível" });
  const [rows] = await pool.query(
    "SELECT id, name, email, cpf, created_at FROM users ORDER BY id DESC LIMIT 50"
  );
  res.json(rows);
});

// --------------------- Auth ----------------------------
app.get("/login", (req, res) => {
  res.render("login", { title: "Área do Assinante" });
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .render("login", { title: "Área do Assinante", error: "Informe e-mail e senha." });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return res
        .status(401)
        .render("login", { title: "Área do Assinante", error: "E-mail ou senha incorretos." });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res
        .status(401)
        .render("login", { title: "Área do Assinante", error: "E-mail ou senha incorretos." });
    }

    // quando ligar sessão:
    // req.session.user = { id: user.id, email: user.email, name: user.name };

    return res.redirect("/assinantes");
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .render("login", { title: "Área do Assinante", error: "Falha no login" });
  }
});

// demo da área de assinantes (substitua por render e sessão quando quiser)
app.get("/assinantes", async (_req, res) => {
  if (!pool) return res.send("<h1>Área do assinante</h1><p>DB indisponível.</p>");
  const [rows] = await pool.query("SELECT id, name, email FROM users ORDER BY id DESC LIMIT 5");
  res.send(`<h1>Área do assinante</h1><pre>${JSON.stringify(rows, null, 2)}</pre>`);
});

// --------------------- Views principais ----------------
app.get("/", async (_req, res) => {
  const [hl, at, dl] = await Promise.all([fetchHighlights(), fetchAttractions(), fetchDownloads()]);

  const highlights = hl.map((h) => ({
    ...h,
    image_url: pub(h.image_url, "/img/placeholder-16x9.jpg"),
    href: h.href || "#",
  }));

  const attractions = at.map((a) => ({
    ...a,
    logo_url: a.logo_url ? pub(a.logo_url) : null,
    image_url: pub(a.image_url, "/img/placeholder-16x9.jpg"),
    color: a.color || "#18a51b",
    href: a.href || "#",
  }));

  const downloads = dl.map((d) => ({
    ...d,
    image_url: pub(d.image_url, "/img/placeholder-4x3.jpg"),
    href: d.href || `/download/${d.id}`,
  }));

  res.render("home", {
    title: "ERO HQ",
    highlights,
    attractions,
    downloads,
    categories: MOCK_CATEGORIES,
  });
});

app.get("/assine", (req, res) => {
  res.render("assine", {
    title: "Assine Já",
    plano: "Ero Premium",           // exemplo
    valor: 2,               // exemplo
    mensagemErro: null
  });
});

// rotas “de mentira” só para não quebrar se alguém acessar direto
app.get("/duvidas", (_req, res) => res.send("<h1>Dúvidas frequentes</h1>"));
app.get("/contato", (_req, res) => res.send("<h1>Contato</h1>"));
app.get("/download/:id", (req, res) => res.send(`<h1>Download ${req.params.id}</h1>`));

// --------------------- Categorias ----------------------
app.get("/c/:categoria", (req, res) => {
  const categoria = req.params.categoria.toLowerCase();

  const categorias = {
    amadoras: {
      nome: "Amadoras",
      descricao: "As melhores produções amadoras feitas por quem realmente entende de prazer!",
      itens: [
        { titulo: "Paixão Real", image_url: "/hq/casalconvencional.jpg" },
        { titulo: "Cenas Caseiras", image_url: "/hq/casal.jpg" },
        { titulo: "Noite Quente", image_url: "/hq/003a.jpg" },
        { titulo: "Flagras Reais", image_url: "/hq/festa.jpg" },
        { titulo: "Vizinhança Ativa", image_url: "/hq/nerd.jpg" },
        { titulo: "Prazer Caseiro", image_url: "/hq/mama.jpg" },
        { titulo: "Sem Roteiro", image_url: "/hq/hq01.jpg" },
        { titulo: "Deu Vontade", image_url: "/hq/hq02.jpg" },
      ],
    },
    animadas: {
      nome: "Animadas",
      descricao: "Animações picantes com histórias e cenas irresistíveis.",
      itens: [
        { titulo: "Festa Proibida", image_url: "/hq/thumb-os-sacanas-filminho-familia-sacana.gif" },
        { titulo: "Paixões em Desenho", image_url: "/hq/anima-nerd-tufos.gif" },
        { titulo: "Lapis de Luxúria", image_url: "/hq/003a.jpg" },
        { titulo: "Traços Quentes", image_url: "/hq/festa.jpg" },
        { titulo: "Motion 18+", image_url: "/hq/nerd.jpg" },
        { titulo: "HQ Animada", image_url: "/hq/mama.jpg" },
        { titulo: "Mini Curta XXX", image_url: "/hq/hq01.jpg" },
        { titulo: "Cartum Apimentado", image_url: "/hq/hq02.jpg" },
      ],
    },
    cartoons: {
      nome: "Cartoons",
      descricao: "Paródias e desenhos quentes dos personagens mais amados.",
      itens: [
        { titulo: "Os Simptoons", image_url: "/hq/thumb-looney-toons-01.jpg" },
        { titulo: "Família Quente", image_url: "/hq/003a.jpg" },
        { titulo: "Toons 18+", image_url: "/hq/festa.jpg" },
        { titulo: "Clássicos Zinzin", image_url: "/hq/nerd.jpg" },
        { titulo: "Paródia Delícia", image_url: "/hq/mama.jpg" },
        { titulo: "Sátira Picante", image_url: "/hq/hq01.jpg" },
        { titulo: "Desenho Sem Censura", image_url: "/hq/hq02.jpg" },
        { titulo: "Quadrado & Caliente", image_url: "/hq/casal.jpg" },
      ],
    },
    parodias: {
      nome: "Paródias",
      descricao: "Versões apimentadas dos clássicos do cinema e da TV.",
      itens: [
        { titulo: "A Bela e a Fera 69", image_url: "/hq/003a.jpg" },
        { titulo: "Super Girl Quente", image_url: "/hq/003a.jpg" },
        { titulo: "Velozes & Sensuais", image_url: "/hq/festa.jpg" },
        { titulo: "Os Vingativos", image_url: "/hq/nerd.jpg" },
        { titulo: "Agentes do Prazer", image_url: "/hq/mama.jpg" },
        { titulo: "Anéis Quentes", image_url: "/hq/hq01.jpg" },
        { titulo: "Guerra Estelar XXX", image_url: "/hq/hq02.jpg" },
        { titulo: "Matrix do Amor", image_url: "/hq/casal.jpg" },
      ],
    },
    quadrinhos: {
      nome: "Quadrinhos",
      descricao: "Histórias ilustradas com roteiros provocantes e arte de tirar o fôlego.",
      itens: [
        { titulo: "O Vizinho", image_url: "/hq/003a.jpg" },
        { titulo: "A Secretária", image_url: "/hq/003a.jpg" },
        { titulo: "Clínica 24h", image_url: "/hq/festa.jpg" },
        { titulo: "Empregadas Gostosas", image_url: "/hq/nerd.jpg" },
        { titulo: "Plantão Médico", image_url: "/hq/mama.jpg" },
        { titulo: "No Escritório", image_url: "/hq/hq01.jpg" },
        { titulo: "Aulas Particulares", image_url: "/hq/hq02.jpg" },
        { titulo: "Síndico Safado", image_url: "/hq/casal.jpg" },
      ],
    },
    tematicas: {
      nome: "Temáticas",
      descricao: "Coleção com os temas mais quentes e populares do mundo adulto.",
      itens: [
        { titulo: "Empregadas Gostosas", image_url: "/hq/thumb-looney-toons-01.jpg" },
        { titulo: "Plantão Médico", image_url: "/hq/thumb-looney-toons-01.jpg" },
        { titulo: "Universitárias", image_url: "/hq/festa.jpg" },
        { titulo: "Professor & Aluna", image_url: "/hq/nerd.jpg" },
        { titulo: "Corporações", image_url: "/hq/mama.jpg" },
        { titulo: "Interditos", image_url: "/hq/hq01.jpg" },
        { titulo: "Pijama Party", image_url: "/hq/hq02.jpg" },
        { titulo: "Viagem de Negócios", image_url: "/hq/casal.jpg" },
      ],
    },
    variadas: {
      nome: "Variadas",
      descricao: "Mistura de tudo o que você mais gosta — sem limites, sem regras.",
      itens: [
        { titulo: "Mistura Quente", image_url: "/hq/003a.jpg" },
        { titulo: "Proibido para Menores", image_url: "/hq/003a.jpg" },
        { titulo: "Hot Pack", image_url: "/hq/festa.jpg" },
        { titulo: "Combo XXX", image_url: "/hq/nerd.jpg" },
        { titulo: "Seleção do Dia", image_url: "/hq/mama.jpg" },
        { titulo: "Lote Premium", image_url: "/hq/hq01.jpg" },
        { titulo: "Mix de Fantasias", image_url: "/hq/hq02.jpg" },
        { titulo: "Picante Surpresa", image_url: "/hq/casal.jpg" },
      ],
    },
  };

  const dados = categorias[categoria];
  if (!dados) return res.status(404).send("Categoria não encontrada.");

  res.render(`categorias/${categoria}`, {
    title: `${dados.nome} - EROHQ`,
    categoriaNome: dados.nome,
    descricao: dados.descricao,
    itens: dados.itens,
  });
});



import axios from "axios";

app.post("/checkout/process", async (req, res) => {
  try {
    const { name, email, cpf, password, plano } = req.body;

    const valor = 2.00;

    const payload = {
      value: Math.round(valor * 100),
      payer_name: name,
      payer_national_registration: cpf,
      webhook_url: "https://erohq.com.br//webhook/pushinpay"
    };

    const response = await axios.post(
      process.env.PUSHINPAY_ENDPOINT,
      payload,
      {
        headers: {
          Authorization: `Bearer ${process.env.PUSHINPAY_API_KEY}`,
          "Content-Type": "application/json",
        }
      }
    );

    const data = response.data;

    console.log("Resposta PushInPay:", data);

    if (data.status === "paid") {
      return res.redirect("/checkout/sucesso");
    }
if (data.status === "created") {
  return res.render("qrcode", {
    qrCodeBase64: data.qr_code_base64,
    qrCode: data.qr_code
  });
}

    if (data.status === "created") {
      // aqui você pode exibir a tela do QR Code
      return res.send(`
        <h1>Pagamento via PIX</h1>
        <p>Escaneie o QR Code para pagar:</p>
        <img src="${data.qr_code_base64}" style="width:300px;">
        <p>Ou copie o código PIX:</p>
        <textarea style="width:100%;height:120px;">${data.qr_code}</textarea>
      `);
    }

    return res.render("assine", {
      title: "Assine Já",
      mensagemErro: "Não foi possível gerar o PIX. Tente novamente."
    });

  } catch (err) {
    console.error("Erro PushInPay:", err.response?.data || err.message);

    return res.render("assine", {
      title: "Assine Já",
      mensagemErro: "Erro ao processar pagamento."
    });
  }
});


app.post("/webhook/pushinpay", (req, res) => {
  const token = req.headers["x-pushinpay-token"];

  if (!token || token !== process.env.PUSHINPAY_WEBHOOK_TOKEN) {
    console.log("TOKEN INVÁLIDO NO WEBHOOK");
    return res.sendStatus(403);
  }

  console.log("Webhook recebido:", req.body);

  // Aqui você valida o status
  if (req.body.status === "paid") {
    console.log("Pagamento confirmado:", req.body.id);
    // Aqui você atualiza no banco se quiser
  }

  res.sendStatus(200);
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Servidor no ar na porta", PORT));
