---
layout: page
title: "AES-128 in Verilog: encryption on an FPGA, checked against the standard"
description: A hardware AES-128 encryptor for the Nexys A7, with a UART front end so a PC can send it 16 bytes and get ciphertext back. Verified from the S-box up with Python, testbenches and a live board test.
importance: 4
category: hardware
img: assets/img/aes/block-diagram.svg
github: https://github.com/harrisoncbrammell/aes-verilog
---

AES is the cipher that protects most of the internet, and it is a surprisingly good hardware project. Every step is a fixed bit-shuffling operation with no branching and no data-dependent loops, which is exactly what logic gates are good at. I built a complete AES-128 encryptor in Verilog with a project partner, Joshua Chen, and put it on a Nexys A7 FPGA. A PC sends it 16 bytes over a serial port and it sends back 16 bytes of ciphertext.

The headline result is plain: the board's output matches the published AES test vector. Everything else on this page is how I got there and how I checked it.

---

## What AES does

AES-128 scrambles a 16-byte block using a 16-byte key. It treats the block as a 4x4 grid of bytes and repeats a round 10 times. Each round has four steps:

1. **SubBytes.** Replace every byte using a fixed lookup table, the S-box. This is the non-linear step that makes the cipher hard to analyze.
2. **ShiftRows.** Rotate each row of the grid by a different amount, so bytes get moved between columns.
3. **MixColumns.** Mix the four bytes in each column with multiplication in a finite field. Together with ShiftRows, this spreads every input byte across the whole block.
4. **AddRoundKey.** XOR the grid with a round key derived from the original key.

The last round skips MixColumns. The round keys come from a **key expansion** that turns the 16-byte key into eleven 16-byte round keys.

That structure maps cleanly onto hardware, and the repo mirrors it: one module per step (`sbox`, `shiftrow`, `MixColumn`, `AddRoundKey`), then modules that combine them into a round and a final round.

---

## The design

**Combinational building blocks, sequential control.** The round modules are purely combinational: give them a state and a round key and the result appears after the gate delays. A small state machine in `AES128_Encryptor` supplies one round per clock cycle: an initial key add, nine full rounds, then the final round, then a one-cycle `done` pulse. Counting the states in the code, a block takes about a dozen cycles, which at 100 MHz is on the order of a tenth of a microsecond.

**Doing one round per cycle** is a deliberate middle path. Unrolling all ten rounds into one giant combinational block would be faster, but the logic would be roughly ten times larger. Doing one bit or one byte at a time would be tiny, but slow. One round per cycle reuses a single round of hardware ten times.

**The S-box is a lookup table.** Each S-box is a 256-entry table, and a state needs 16 of them side by side, one per byte, so `aes_sbox_128` is sixteen copies of `sbox`. The key expansion needs S-boxes too. On an FPGA, the tool maps all of this to ordinary logic LUTs, with no block RAM.

**Keys are expanded on the fly.** Instead of computing and storing all eleven round keys first, the state machine keeps the current round key in a register and the key-expansion module computes the next one each cycle.

**The UART front end.** The board-specific top module, `nexys.v`, runs its own small state machine: collect 16 bytes from the serial port, pulse `start`, wait for `done`, send the 16 ciphertext bytes back. The serial link is 115,200 baud, 8 data bits, no parity, one stop bit. Keeping this separate from the AES core means the core knows nothing about serial timing, which is why it is easy to reuse on another board.

---

## How I checked it

Cryptographic hardware that is almost right is completely wrong, so the verification was the main job. I worked bottom-up, one layer at a time:

- **S-box.** A Python script compares all 256 entries of the Verilog S-box against the AES standard table.
- **One round.** A testbench runs the round core with a known key and plaintext and prints the intermediate values after SubBytes, ShiftRows, MixColumns and AddRoundKey. A Jupyter notebook computes the same steps in Python so the two can be compared line by line.
- **Full encryption.** The standard example from the AES specification: key `000102030405060708090a0b0c0d0e0f`, plaintext `00112233445566778899aabbccddeeff`, expected ciphertext `69c4e0d86a7b0430d8cdb78070b4c55a`.
- **On the board.** A Python script opens the serial port, sends the plaintext to the FPGA, and compares the reply with what a reference AES library computes for the same input.

The value of the layers is in finding where a bug is. If only the last check fails, you know the problem is in the glue. If the S-box check fails, you do not waste an evening staring at MixColumns.

{% include figure.liquid loading="eager" path="assets/img/aes/block-diagram.svg" class="img-fluid rounded z-depth-1" caption="The encryptor and its UART front end. One AES round happens per clock cycle." %}

<!-- FIGURE NEEDED: terminal screenshot or photo of the board test showing Expected / Received / Match: True -->

---

## What I would change

- **It encrypts exactly one block with a fixed demo key.** The key is hard-coded in the board top level. A usable design would accept a key over the serial port and support a mode beyond ECB, which on its own leaks patterns in the data.
- **No protection against side channels.** Table-lookup S-boxes and unprotected logic can leak information through power use and timing. This is a learning project, and it should not guard anything real.
- **Performance numbers are estimates.** The repo's notes quote resource use and clock speed, but I have not run a proper timing and utilization report to put on this page.
- **Encryption only.** There is no decryption path.

<!-- TODO (Harrison): add the real story. Which step gave you the most trouble (MixColumns field math? key expansion indexing? the UART timing)? How was the work split with Joshua? Your CV says UART and SPI interfaces, but the repo only contains UART. Is there SPI code that isn't pushed, or should the CV say UART only? -->

---

## Resources

All of the RTL, testbenches, verification scripts and the Nexys A7 project are on GitHub, with separate documents for the module reference, the verification plan and the board setup:

**[github.com/harrisoncbrammell/aes-verilog](https://github.com/harrisoncbrammell/aes-verilog)**

The reference the whole design was checked against is the NIST AES specification (FIPS 197).
