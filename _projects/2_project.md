---
layout: page
title: "HB-823: a 16-bit CPU from the instruction set up"
description: I designed a small 16-bit instruction set and built a single-cycle CPU for it in SystemVerilog, with a testbench for every module and a program-level debugger that decodes each instruction as it runs.
importance: 2
category: hardware
github: https://github.com/harrisoncbrammell/HB-823-cpu
giscus_comments: true
---

HB-823 is a 16-bit processor I built in SystemVerilog in spring 2026. It has its own instruction set (13 instructions, 4-bit opcodes), a 16-register file, an ALU, a branch comparator, and 1K-word instruction and data memories. It executes one instruction per clock cycle. Every datapath module has its own testbench, and a top-level testbench loads an assembled program from a file and runs it end to end.

It is not fast and it is not meant to be. The point was to make every decision a CPU designer makes, and then be able to say which one I'd change.

---

## What a single-cycle CPU actually is

Every CPU repeats the same loop: fetch an instruction, figure out what it means, do it, and move on. A **single-cycle** design does all of that inside one clock tick. The program counter (PC) points at an instruction, the instruction memory hands it over, the control unit decodes it, the ALU computes, the result is written back, and the PC is updated. All in one cycle.

That makes it the easiest design to reason about, because there is no hidden state between stages. It also makes the clock slow, since the period has to cover the longest path through the whole machine. Real processors pipeline that path into stages to run faster. I wanted to understand the simple version fully first, because pipelining is just this design cut into pieces, plus the hazards that cutting it creates.

---

## The instruction set

I designed the ISA before writing any hardware. Every instruction is 16 bits wide with a 4-bit opcode on top.

| Opcode        | Instruction        | What it does                                                 |
| ------------- | ------------------ | ------------------------------------------------------------ |
| `0000`        | ADD                | rd = rs1 + rs2                                               |
| `0001`        | SUB                | rd = rs1 - rs2                                               |
| `0010`        | AND                | rd = rs1 & rs2                                               |
| `0011`        | OR                 | rd = rs1 \| rs2                                              |
| `0101`        | LI                 | load an 8-bit immediate into rd                              |
| `0110`        | LW                 | load a word from data memory                                 |
| `0111`        | SW                 | store a word to data memory                                  |
| `1000`-`1011` | BEQ, BNE, BLT, BGE | branch (PC-relative, 4-bit signed offset)                    |
| `1100`        | JAL                | jump (PC-relative, 8-bit offset) and save the return address |
| `1111`        | HALT               | stop                                                         |

Sixteen registers need four bits to name, and so do the opcodes, so a three-register instruction fits as `opcode | rd | rs1 | rs2` in four nibbles. Register 0 is hard-wired to zero: reads always return 0 and writes to it are ignored. That gives you a free zero constant and a free "discard" destination without spending an instruction on either.

---

## The datapath

The datapath is a handful of small modules wired together in `cpu_top.sv`:

- **pc**: a register holding the current address, with an asynchronous reset to 0.
- **instruction_mem / data_mem**: 1K words each, so a 10-bit address.
- **reg_file**: 16 x 16 bits, two combinational read ports, one clocked write port.
- **immediate_gen**: sign-extends either the low 8 bits or the low 4 bits of the instruction, depending on instruction type.
- **alu**: add, subtract, AND, OR on signed 16-bit values.
- **branch_comp**: compares the two register outputs and raises "equal" and "less than" flags.
- **muxes**: choose the next PC, the ALU inputs, and what gets written back to a register.

The interesting module is the control unit. It is a single combinational block that turns the opcode into about eight control signals. Here is the shape of it:

```systemverilog
always_comb begin
    // defaults first, so nothing infers a latch
    PC_Sel = 0; A_Sel = 0; B_Sel = 0; ALU_select = 2'b00;
    WB_Sel = 2'b00; RegWEn = 0; MemWrite = 0; imm_sel = 0;

    case (opcode)
        SUB: begin RegWEn = 1; ALU_select = 2'b01; end
        BEQ: begin PC_Sel = BrEq; A_Sel = 1; B_Sel = 1; imm_sel = 1; end
        JAL: begin PC_Sel = 1; A_Sel = 1; B_Sel = 1; RegWEn = 1; WB_Sel = 2'b10; end
        // ...
    endcase
end
```

Two things I like about how this came out.

**Branches and jumps reuse the ALU.** A branch has to compute `PC + offset`. Rather than add a dedicated adder, the control unit just points the ALU's A input at the PC and its B input at the immediate. The comparator decides whether to take the result, via `PC_Sel`. A jump does the same thing, unconditionally, and also writes `PC + 1` into a register so you can come back. One ALU ends up doing arithmetic, address calculation and branch targets.

**The defaults come first.** In combinational SystemVerilog, if any code path forgets to assign an output, the synthesizer infers a latch, which is hardware you did not mean to build. Assigning every output a safe value at the top of the block means a typo or an unhandled opcode costs you a no-op instead of a mystery storage element. `HALT` is just "leave every enable off", so state stops changing.

---

## How I tested it

A CPU is a lot of small things that all have to be right at once, so I tested from the bottom up.

- **One testbench per module**, ten in all, each runnable on its own. The immediate generator and some others use randomized stimulus with a seed passed in from the command line, so a failure can be reproduced exactly.
- **One Makefile** compiles and simulates any module with Icarus Verilog: `make MODULE=alu` runs the ALU testbench, and `make` alone runs the whole CPU.
- **A top-level testbench** that loads `program.mem`, runs the processor, and checks the results. In early April I turned this into a general program debugger. It takes any assembled program, decodes each instruction as it executes, and prints what the machine is doing, so I could stop guessing at waveforms and read the program trace instead.

The first end-to-end milestone was a commit I labeled "verified all instruction", where every opcode had been exercised through the full datapath.

The test program in the repo loads constants with `LI`, does arithmetic, then walks through each of the four branch types, with a `HALT` after each branch so a wrong branch decision stops the run in an obviously wrong place.

<!-- FIGURE NEEDED: block diagram of the datapath (PC, imem, regfile, ALU, comparator, dmem, the three muxes) with control signals labeled -->
<!-- FIGURE NEEDED: GTKWave screenshot of a branch being taken, or the debugger output for program.mem -->

---

## What I would change

These are the limits of the design as it stands, not apologies.

- **It is not pipelined.** The clock period is the whole fetch-to-writeback path. The obvious next step is splitting it into five stages and dealing with the hazards that creates.
- **No stalls or exceptions.** `HALT` freezes the machine and an unknown opcode does nothing. A real design would trap on it.
- **Small branch reach.** A 4-bit signed offset only reaches -8 to +7 instructions, which is fine for short loops and not much else.
- **Tiny immediates.** An 8-bit load-immediate means building larger constants takes several instructions.
- **No assembler of my own.** I wrote programs as hex words by hand. An assembler would make the test programs readable.

<!-- TODO (Harrison): add 1-2 real stories here. What bug cost you the most time? Was there a decision in the ISA you changed after starting the datapath? Which testbench caught something? Replace this comment with the story; that section is what makes the page believable. -->

---

## Resources

The whole design, with testbenches, Makefile and the test program, is on GitHub:

**[github.com/harrisoncbrammell/HB-823-cpu](https://github.com/harrisoncbrammell/HB-823-cpu)**

To run it you need Icarus Verilog (`iverilog`) and, if you want waveforms, GTKWave. Then `make` runs the full CPU and `make MODULE=alu` runs a single module.
