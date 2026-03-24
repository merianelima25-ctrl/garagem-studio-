import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "./firebase";

import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

type Aluno = {
  id: string;
  nome: string;
  valor: number;
  data: string;
  pago: boolean;
  telefone?: string;
};

type Pagamento = {
  id: string;
  alunoId: string;
  nome: string;
  valor: number;
  dataPagamento: string;
  mesReferencia: string;
};

export default function App() {
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);

  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [data, setData] = useState("");
  const [telefone, setTelefone] = useState("");

  const [mesSelecionado, setMesSelecionado] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const normalizarMes = (mes: string) => {
    if (mes.includes("/")) {
      const [m, y] = mes.split("/");
      return `${y}-${m.padStart(2, "0")}`;
    }
    return mes;
  };

  const formatarMes = (mes: string) =>
    new Date(mes + "-01").toLocaleDateString("pt-BR", {
      month: "short",
      year: "numeric",
    });

  // 🔥 FIREBASE
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "alunos"), (snap) => {
      setAlunos(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Aluno, "id">),
        }))
      );
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "pagamentos"), (snap) => {
      setPagamentos(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Pagamento, "id">),
        }))
      );
    });
    return () => unsub();
  }, []);

  // ➕ ADICIONAR
  const adicionarAluno = async () => {
    if (!nome || !valor || !data) return;

    await addDoc(collection(db, "alunos"), {
      nome,
      valor: Number(valor),
      data,
      telefone,
      pago: false,
    });

    setNome("");
    setValor("");
    setData("");
    setTelefone("");
  };

  // ❌ DELETAR (REMOVE TUDO)
  const deletarAluno = async (id: string) => {
    await deleteDoc(doc(db, "alunos", id));

    const q = query(collection(db, "pagamentos"), where("alunoId", "==", id));
    const snap = await getDocs(q);

    snap.forEach(async (d) => {
      await deleteDoc(doc(db, "pagamentos", d.id));
    });
  };

  // 💰 PAGAR
  const pagar = async (aluno: Aluno) => {
    await updateDoc(doc(db, "alunos", aluno.id), { pago: true });

    const hoje = new Date();
    const mes =
      hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0");

    await addDoc(collection(db, "pagamentos"), {
      alunoId: aluno.id,
      nome: aluno.nome,
      valor: aluno.valor,
      dataPagamento: hoje.toISOString(),
      mesReferencia: mes,
    });
  };

  // 🔄 DESFAZER
  const desfazer = async (aluno: Aluno) => {
    await updateDoc(doc(db, "alunos", aluno.id), { pago: false });

    const q = query(
      collection(db, "pagamentos"),
      where("alunoId", "==", aluno.id)
    );

    const snap = await getDocs(q);

    snap.forEach(async (d) => {
      await deleteDoc(doc(db, "pagamentos", d.id));
    });
  };

  // 📲 WHATSAPP
  const cobrarWhatsApp = (aluno: Aluno) => {
    if (!aluno.telefone) {
      alert("Aluno sem telefone!");
      return;
    }

    const mensagem = `Olá ${aluno.nome}, tudo bem? 👋

Estamos passando para lembrar do pagamento da mensalidade no valor de R$ ${aluno.valor}.

Qualquer dúvida estamos à disposição 🙂`;

    const url = `https://wa.me/55${aluno.telefone}?text=${encodeURIComponent(
      mensagem
    )}`;

    window.open(url, "_blank");
  };

  // 📊 CALCULOS
  const totalMes = pagamentos
    .filter((p) => normalizarMes(p.mesReferencia) === mesSelecionado)
    .reduce((acc, p) => acc + Number(p.valor), 0);

  const atrasados = alunos.filter(
    (a) => !a.pago && new Date(a.data) < new Date()
  );

  // 📈 GRÁFICO
  const agrupado: Record<string, number> = {};
  pagamentos.forEach((p) => {
    const mes = normalizarMes(p.mesReferencia);
    agrupado[mes] = (agrupado[mes] || 0) + Number(p.valor);
  });

  const chartData = {
    labels: Object.keys(agrupado).map(formatarMes),
    datasets: [
      {
        label: "Faturamento",
        data: Object.values(agrupado),
        backgroundColor: "#3b82f6",
        borderRadius: 8,
      },
    ],
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "Arial" }}>
      {/* MENU */}
      <div
        style={{
          width: 220,
          background: "#0f172a",
          color: "#fff",
          padding: 20,
        }}
      >
        <h2>🚀 Garagem</h2>
        <p>Dashboard</p>
        <p>Alunos</p>
        <p>Financeiro</p>
      </div>

      {/* CONTEÚDO */}
      <div style={{ flex: 1, padding: 30, background: "#f1f5f9" }}>
        <h1>Dashboard</h1>

        <input
          type="month"
          value={mesSelecionado}
          onChange={(e) => setMesSelecionado(e.target.value)}
        />

        {/* CARDS */}
        <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
          <div style={card("#22c55e")}>💰 R$ {totalMes}</div>
          <div style={card("#ef4444")}>⚠️ {atrasados.length}</div>
          <div style={card("#f59e0b")}>👥 {alunos.length}</div>
        </div>

        {/* GRÁFICO */}
        <div style={box}>
          <h2>Faturamento</h2>
          <Bar data={chartData} />
        </div>

        {/* FORM */}
        <div style={box}>
          <h2>Cadastrar Aluno</h2>
          <input
            placeholder="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <input
            placeholder="Valor"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
          <input
            placeholder="Telefone (73999999999)"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
          <button onClick={adicionarAluno}>Cadastrar</button>
        </div>

        {/* LISTA */}
        <div style={box}>
          <h2>Alunos</h2>
          {alunos.map((a) => (
            <div key={a.id} style={item}>
              <div>
                {a.nome} - R$ {a.valor}
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                {!a.pago && <button onClick={() => pagar(a)}>✅</button>}
                {a.pago && <button onClick={() => desfazer(a)}>↩️</button>}
                <button onClick={() => cobrarWhatsApp(a)}>💬</button>
                <button onClick={() => deletarAluno(a.id)}>❌</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 🎨 ESTILO
const card = (color: string) => ({
  flex: 1,
  background: color,
  padding: 20,
  borderRadius: 12,
  color: "#fff",
  fontSize: 20,
  fontWeight: "bold",
});

const box = {
  background: "#fff",
  padding: 20,
  borderRadius: 12,
  marginTop: 20,
};

const item = {
  display: "flex",
  justifyContent: "space-between",
  marginTop: 10,
};
