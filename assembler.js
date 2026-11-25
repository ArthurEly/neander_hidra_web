// Montador Neander + SUB (0x70) compatível com Hidra

const NEANDER_ISA = {
  NOP: { opcode: 0x00, size: 1 },
  STA: { opcode: 0x10, size: 2 },
  LDA: { opcode: 0x20, size: 2 },
  ADD: { opcode: 0x30, size: 2 },
  OR:  { opcode: 0x40, size: 2 },
  AND: { opcode: 0x50, size: 2 },
  NOT: { opcode: 0x60, size: 1 },
  SUB: { opcode: 0x70, size: 2 }, // Extensão do Trabalho Final
  JMP: { opcode: 0x80, size: 2 },
  JN:  { opcode: 0x90, size: 2 },
  JZ:  { opcode: 0xA0, size: 2 },
  HLT: { opcode: 0xF0, size: 1 }
};

function parseNumber(token) {
  const t = token.trim();
  if (/^0x[0-9a-fA-F]+$/.test(t)) return parseInt(t, 16);
  if (/^0b[01]+$/.test(t)) return parseInt(t.slice(2), 2);
  if (/^[0-9][0-9a-fA-F]*[hH]$/.test(t)) return parseInt(t.slice(0, -1), 16);
  if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  return null;
}

function toByte(val) {
  return ((val % 256) + 256) % 256;
}

function stripComment(line) {
  let out = line;
  const semi = out.indexOf(";");
  if (semi !== -1) out = out.slice(0, semi);
  const slash = out.indexOf("//");
  if (slash !== -1) out = out.slice(0, slash);
  return out.trim();
}

function assembleNeander(source) {
  const mem = new Uint8Array(256);
  const labels = {};
  const lines = source.split(/\r?\n/);
  const parsedLines = [];

  // Passo 1: coleta labels e calcula endereços
  let lc = 0; // Location Counter
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    let clean = stripComment(lines[i]);
    if (!clean) continue;

    // Suporta LABEL: restante da linha
    const colonIdx = clean.indexOf(":");
    if (colonIdx !== -1) {
      const labelName = clean.slice(0, colonIdx).trim().toUpperCase();
      if (!/^[A-Z_][A-Z0-9_]*$/.test(labelName)) {
        throw new Error(`Linha ${lineNo}: rótulo inválido "${labelName}".`);
      }
      if (labels[labelName] !== undefined) {
        throw new Error(`Linha ${lineNo}: rótulo "${labelName}" duplicado.`);
      }
      labels[labelName] = lc;
      clean = clean.slice(colonIdx + 1).trim();
      if (!clean) continue;
    }

    const parts = clean.split(/[\s,]+/).filter(Boolean);
    const op = parts[0].toUpperCase();

    if (op === "ORG") {
      if (parts.length !== 2) throw new Error(`Linha ${lineNo}: ORG espera 1 endereço.`);
      const addr = parseNumber(parts[1]);
      if (addr === null || addr < 0 || addr > 255) {
        throw new Error(`Linha ${lineNo}: endereço inválido em ORG "${parts[1]}".`);
      }
      lc = addr;
      continue;
    }

    if (op === "EQU") {
      throw new Error(`Linha ${lineNo}: use "NOME: DB valor" ou "ORG" para dados.`);
    }

    if (op === "DB") {
      if (parts.length < 2) throw new Error(`Linha ${lineNo}: DB precisa de ao menos 1 valor.`);
      const args = parts.slice(1);
      if (lc + args.length > 256) throw new Error(`Linha ${lineNo}: estouro de memória (>255).`);
      parsedLines.push({ lineNo, addr: lc, type: "DB", args });
      lc += args.length;
      continue;
    }

    const instr = NEANDER_ISA[op];
    if (!instr) {
      throw new Error(`Linha ${lineNo}: instrução desconhecida "${op}".`);
    }
    if (instr.size === 1 && parts.length !== 1) {
      throw new Error(`Linha ${lineNo}: "${op}" não recebe operando.`);
    }
    if (instr.size === 2 && parts.length !== 2) {
      throw new Error(`Linha ${lineNo}: "${op}" espera 1 operando.`);
    }
    if (lc + instr.size > 256) {
      throw new Error(`Linha ${lineNo}: programa excede 256 bytes.`);
    }

    parsedLines.push({
      lineNo,
      addr: lc,
      type: "INSTR",
      op,
      instr,
      operand: parts[1] || null
    });
    lc += instr.size;
  }

  // Passo 2: gera código de máquina
  const addrToLine = {};
  for (const item of parsedLines) {
    if (item.type === "DB") {
      item.args.forEach((arg, idx) => {
        let v = parseNumber(arg);
        if (v === null) {
          const sym = arg.toUpperCase();
          if (labels[sym] !== undefined) v = labels[sym];
        }
        if (v === null || v < -128 || v > 255) {
          throw new Error(`Linha ${item.lineNo}: valor inválido em DB "${arg}".`);
        }
        mem[item.addr + idx] = toByte(v);
        addrToLine[item.addr + idx] = item.lineNo;
      });
    } else {
      mem[item.addr] = item.instr.opcode;
      addrToLine[item.addr] = item.lineNo;
      if (item.instr.size === 2) {
        let target = parseNumber(item.operand);
        if (target === null) {
          const sym = item.operand.toUpperCase();
          if (labels[sym] === undefined) {
            throw new Error(`Linha ${item.lineNo}: rótulo não definido "${item.operand}".`);
          }
          target = labels[sym];
        }
        if (target < 0 || target > 255) {
          throw new Error(`Linha ${item.lineNo}: endereço fora da faixa (0..255): ${target}.`);
        }
        mem[item.addr + 1] = toByte(target);
      }
    }
  }

  return { mem, labels, addrToLine };
}

function generateCOE(mem, radix = 10) {
  const values = Array.from(mem).map(v =>
    radix === 16 ? v.toString(16).toUpperCase().padStart(2, "0") : String(v)
  );
  return `memory_initialization_radix=${radix};\nmemory_initialization_vector=\n${values.join(",\n")};`;
}

function generateMIF(mem) {
  return Array.from(mem).map(v => v.toString(2).padStart(8, "0")).join("\n");
}
