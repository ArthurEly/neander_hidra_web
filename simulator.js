// Simulador Neander + SUB (0x70) com contagem exata de ciclos da UC Verilog

function toSigned8(u8) {
  return u8 >= 128 ? u8 - 256 : u8;
}

class NeanderSimulator {
  constructor() {
    this.initialMem = new Uint8Array(256);
    this.mem = new Uint8Array(256);
    this.reset();
  }

  load(memArray) {
    this.initialMem = new Uint8Array(memArray);
    this.reset();
  }

  reset() {
    this.mem = new Uint8Array(this.initialMem);
    this.ac = 0;
    this.pc = 0;
    this.ri = 0;
    this.n = false;
    this.z = true; // AC inicia em 0
    this.halted = false;
    this.instructions = 0;
    this.cycles = 0;
    this.lastWrittenAddr = -1;
  }

  updateFlags() {
    this.z = (this.ac === 0);
    this.n = ((this.ac & 0x80) !== 0);
  }

  step() {
    if (this.halted) return false;

    const opcode = this.mem[this.pc] & 0xF0;
    this.ri = this.mem[this.pc];
    this.pc = (this.pc + 1) & 0xFF;
    this.instructions += 1;
    this.lastWrittenAddr = -1;

    switch (opcode) {
      case 0x00: // NOP
        this.cycles += 4;
        break;

      case 0x10: { // STA end
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.mem[addr] = this.ac;
        this.lastWrittenAddr = addr;
        this.cycles += 8;
        break;
      }

      case 0x20: { // LDA end
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.ac = this.mem[addr];
        this.updateFlags();
        this.cycles += 8;
        break;
      }

      case 0x30: { // ADD end
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.ac = (this.ac + this.mem[addr]) & 0xFF;
        this.updateFlags();
        this.cycles += 8;
        break;
      }

      case 0x40: { // OR end
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.ac = (this.ac | this.mem[addr]) & 0xFF;
        this.updateFlags();
        this.cycles += 8;
        break;
      }

      case 0x50: { // AND end
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.ac = (this.ac & this.mem[addr]) & 0xFF;
        this.updateFlags();
        this.cycles += 8;
        break;
      }

      case 0x60: // NOT
        this.ac = (~this.ac) & 0xFF;
        this.updateFlags();
        this.cycles += 4;
        break;

      case 0x70: { // SUB end (AC <- AC - MEM[end] em complemento de 2)
        const addr = this.mem[this.pc];
        this.pc = (this.pc + 1) & 0xFF;
        this.ac = (this.ac + ((~this.mem[addr]) & 0xFF) + 1) & 0xFF;
        this.updateFlags();
        this.cycles += 8;
        break;
      }

      case 0x80: { // JMP end
        const addr = this.mem[this.pc];
        this.pc = addr;
        this.cycles += 6;
        break;
      }

      case 0x90: { // JN end
        const addr = this.mem[this.pc];
        if (this.n) {
          this.pc = addr;
          this.cycles += 6;
        } else {
          this.pc = (this.pc + 1) & 0xFF;
          this.cycles += 4;
        }
        break;
      }

      case 0xA0: { // JZ end
        const addr = this.mem[this.pc];
        if (this.z) {
          this.pc = addr;
          this.cycles += 6;
        } else {
          this.pc = (this.pc + 1) & 0xFF;
          this.cycles += 4;
        }
        break;
      }

      case 0xF0: // HLT
        this.halted = true;
        this.cycles += 4;
        return false;

      default:
        // Opcode indefinido: avança 1 ciclo para evitar travamento
        this.cycles += 4;
        break;
    }

    return true;
  }

  run(maxSteps = 50000) {
    let steps = 0;
    while (!this.halted && steps < maxSteps) {
      this.step();
      steps++;
    }
    return { halted: this.halted, steps };
  }
}
