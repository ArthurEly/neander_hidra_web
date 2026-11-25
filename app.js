const sim = new NeanderSimulator();
let memDisplayMode = "signed"; // 'hex' | 'dec' | 'signed'
let exportFormat = "coe10";    // 'coe10' | 'coe16' | 'bin'
let lastAssembledMem = new Uint8Array(256);

function setStatus(msg, isError = false) {
  const box = document.getElementById("asm-status");
  box.textContent = msg;
  box.className = "status-box " + (isError ? "err" : "ok");
}

function doAssemble() {
  const src = document.getElementById("asm-editor").value;
  try {
    const { mem, labels } = assembleNeander(src);
    lastAssembledMem = mem;
    sim.load(mem);
    const labelCount = Object.keys(labels).length;
    setStatus(`Montado com sucesso! ${labelCount} rótulo(s) resolvido(s). Pronto para executar ou exportar .coe/.bin.`);
    renderAll();
    return true;
  } catch (err) {
    setStatus(err.message, true);
    return false;
  }
}

function doStep() {
  if (sim.instructions === 0 && sim.pc === 0 && !sim.halted) {
    // garante que está usando o último código montado
  }
  sim.step();
  renderAll();
}

function doRun() {
  const res = sim.run(50000);
  if (!res.halted) {
    setStatus(`Aviso: execução interrompida após 50.000 passos sem HLT (possível loop infinito).`, true);
  }
  renderAll();
}

function doReset() {
  sim.reset();
  renderAll();
}

function loadExample(key) {
  const ex = NEANDER_EXAMPLES[key];
  if (!ex) return;
  document.getElementById("asm-editor").value = ex.codigo;
  doAssemble();
}

function setMemDisplayMode(mode) {
  memDisplayMode = mode;
  renderMemory();
}

function setExportFormat(fmt) {
  exportFormat = fmt;
  renderExport();
}

function getExportContent() {
  if (exportFormat === "coe10") return generateCOE(lastAssembledMem, 10);
  if (exportFormat === "coe16") return generateCOE(lastAssembledMem, 16);
  return generateMIF(lastAssembledMem);
}

function downloadExport() {
  const content = getExportContent();
  const ext = exportFormat === "bin" ? "bin" : "coe";
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `neander_prog.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
}

function copyExport() {
  const content = getExportContent();
  if (navigator.clipboard) {
    navigator.clipboard.writeText(content);
    setStatus(`Conteúdo (${exportFormat.toUpperCase()}) copiado para a área de transferência!`);
  }
}

function renderRegisters() {
  const acSigned = toSigned8(sim.ac);
  document.getElementById("reg-ac").textContent = `${acSigned} (0x${sim.ac.toString(16).toUpperCase().padStart(2, "0")})`;
  document.getElementById("reg-ac-sub").textContent = `bin: ${sim.ac.toString(2).padStart(8, "0")} | uint: ${sim.ac}`;

  document.getElementById("reg-pc").textContent = `0x${sim.pc.toString(16).toUpperCase().padStart(2, "0")} (${sim.pc})`;
  document.getElementById("reg-ri").textContent = `0x${sim.ri.toString(16).toUpperCase().padStart(2, "0")}`;

  document.getElementById("reg-flags").textContent = `N=${sim.n ? 1 : 0}  Z=${sim.z ? 1 : 0}`;
  document.getElementById("reg-hlt").textContent = sim.halted ? "PARADO (HLT)" : "ATIVO";

  const timeNs = sim.cycles * 20; // 50 MHz -> 20 ns/ciclo
  document.getElementById("reg-stats").textContent = `${sim.instructions} instr. | ${sim.cycles} ciclos`;
  document.getElementById("reg-time").textContent = `@50 MHz: ${timeNs} ns (${(timeNs / 1000).toFixed(3)} µs)`;
}

function formatMemVal(v) {
  if (memDisplayMode === "hex") return v.toString(16).toUpperCase().padStart(2, "0");
  if (memDisplayMode === "dec") return String(v);
  return String(toSigned8(v));
}

function renderMemory() {
  const grid = document.getElementById("mem-grid");
  let html = "";
  for (let i = 0; i < 256; i++) {
    const cls = ["mem-cell"];
    if (i === sim.pc) cls.push("pc");
    if (i === sim.lastWrittenAddr) cls.push("written");
    const v = sim.mem[i];
    html += `<div class="${cls.join(" ")}" title="Addr ${i} (0x${i.toString(16).toUpperCase().padStart(2, "0")}): uint=${v}, int=${toSigned8(v)}, hex=0x${v.toString(16).toUpperCase().padStart(2, "0")}">
      <span class="addr">${i.toString(16).toUpperCase().padStart(2, "0")}</span>
      <span class="val">${formatMemVal(v)}</span>
    </div>`;
  }
  grid.innerHTML = html;
}

function renderExport() {
  document.getElementById("export-preview").textContent = getExportContent();
}

function renderAll() {
  renderRegisters();
  renderMemory();
  renderExport();
}

document.addEventListener("DOMContentLoaded", () => {
  const sel = document.getElementById("example-select");
  Object.entries(NEANDER_EXAMPLES).forEach(([k, ex]) => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = ex.nome;
    sel.appendChild(opt);
  });
  loadExample("teste_sub");
});
