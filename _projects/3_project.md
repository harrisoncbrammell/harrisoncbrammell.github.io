---
layout: page
title: "Balance Beam: a tilt-controlled game in pure hardware"
description: A reflex game for the Nexys FPGA board with no processor at all. An SPI driver reads the on-board accelerometer, and Verilog state machines handle the ball physics, the rounds, and the LED display.
importance: 3
category: hardware
img: assets/img/balance-beam/block-diagram.svg
github: https://github.com/harrisoncbrammell/balance-beam
---

Balance Beam is a game that runs entirely in logic gates. You hold a Nexys FPGA board, tilt it, and a ball (one lit LED out of sixteen) slides along the LED strip. Keep it inside the dark safe zone for 15 seconds and you advance to the next round, where the ball gets twitchier. Touch the lit "wall" and every LED turns on. Game over.

There is no CPU, no software, and no operating system. The accelerometer is read by a state machine, the physics is a counter and an adder, and the score display is a multiplexer. If you have only ever written code that a processor executes, this is a good way to see what the processor was hiding from you.

---

## Why a game is a good way to learn hardware design

A game forces you to deal with real-world inputs, timing and a human on the other end who notices when it feels wrong. It also splits naturally into modules that each do one job, which is exactly how hardware should be organized:

| Module            | Job                                                                            |
| ----------------- | ------------------------------------------------------------------------------ |
| `accel_driver`    | Talk to the ADXL362 accelerometer over SPI and produce 12-bit X, Y, Z readings |
| `led_ball_ctrl`   | Ball physics, round timer, safe zone, game over                                |
| `seven_seg_drive` | Show the round number on the 7-segment display                                 |
| `game_logic`      | The top level: wires everything to the board's pins                            |

Only `game_logic` knows anything about the Nexys board. The other three have no pin names in them, so moving the game to a different board means rewriting one file and the pin constraints.

---

## Reading the accelerometer over SPI

SPI is a four-wire serial protocol: a clock (`SCLK`), a chip-select (`CS`), data out (`MOSI`) and data in (`MISO`). The FPGA is the master, so it generates the clock and decides when each bit moves.

The driver is a small state machine that does what the ADXL362 datasheet asks:

1. Wait about 10 ms after power-up for the sensor to boot.
2. Send a soft-reset command (write `0x52` to register `0x1F`) and wait another 10 ms.
3. Write `0x02` to the power register (`0x2D`) to switch the sensor into measurement mode.
4. Repeatedly issue a read command (`0x0B`) starting at the X-axis register and shift in the six data bytes, which hold 12 bits each for X, Y and Z.

The SPI clock is made by dividing the 100 MHz board clock down by a counter, giving a slower, safe 1 MHz. The data line is driven from a shift register, so the next bit is already stable before each clock edge. Getting that edge timing right is the part of SPI that bites: if you change the data at the wrong moment, the sensor reads garbage.

I wrote a separate little test module (`accel_driver_test`) that puts raw readings on the 7-segment display and lets you cycle through axes with a button. It was the easiest way to confirm the sensor was alive before building anything on top of it. This is the habit I would repeat on any project: test each layer on real hardware before stacking the next one on it.

---

## The physics, in integer arithmetic

The ball's position is a number from 0 to 16,000. Each LED is a 1,000-unit slot, so the LED to light is just `position / 1000`. Using 1,000 units per LED instead of one gives the ball room to move smoothly and at different speeds. With one unit per LED, the slowest possible motion would already be one LED per update.

Every millisecond (a counter that hits 100,000 cycles of the 100 MHz clock), the ball moves:

```verilog
position <= position + dynamic_speed;
```

where `dynamic_speed` is the tilt reading, scaled up with each round:

```verilog
assign dynamic_speed = speed_32 + ((speed_32 >>> 2) * (round_num - 1));
```

That `>>> 2` is an arithmetic shift, a divide by four with the sign preserved, so each round adds 25% of the base sensitivity. A right-shift costs no logic at all, whereas a general divider would be large. Hardware designers do this constantly: choose the numbers so the math becomes wires.

The safe zone is seven LEDs wide, centered on a point that gets re-randomized each round to somewhere between LED 5 and LED 10. FPGAs have no random number function, so the "randomness" is a free-running 8-bit counter, sampled at the moment a round ends and mixed with the current tilt reading. A human cannot time their round endings to 10 nanoseconds, so it behaves randomly enough for a game.

A 15-second round is `1,500,000,000` clock cycles at 100 MHz. That is a 31-bit counter, which is a good reminder that "a long time" for a person is a few billion ticks for the chip.

---

## The display

The 7-segment display shares its segment lines across all digits, so you can only light one digit at a time. The trick is to cycle through the digits fast enough (hundreds of times a second) that your eye sees them all lit at once. The driver does this with a free-running counter whose top bits pick the active digit, splits the round number into tens and ones, and skips the tens digit when it would be a leading zero.

<!-- FIGURE NEEDED: photo or short video of the board mid-game (the ball LED, the lit walls, the round number) -->

{% include figure.liquid loading="eager" path="assets/img/balance-beam/block-diagram.svg" class="img-fluid rounded z-depth-1" caption="How the four modules connect. Only the top level touches board pins." %}

---

## What I would change

- **The game-over signal never leaves the module.** `led_ball_ctrl` has a `game_over` output, but the top level leaves it unconnected. The all-LEDs-on state is the only feedback. A real design would use that signal for a restart delay or a score display.
- **No calibration.** The game maps raw tilt straight to speed. If a board sits slightly off level, the ball would drift. A startup step that samples the resting reading and subtracts it would fix that.
- **The "random" zone is weak.** It depends on a counter and tilt, so it is not truly random. Fine for a game, wrong for anything that matters.
- **The test coverage is hardware-only.** I verified the pieces on the board. A simulation testbench for the ball controller would catch physics regressions without a board on the desk.

<!-- TODO (Harrison): add the real story. What went wrong with the SPI driver first? How did you tune the sensitivity? Did the 25% per round feel right on the first try? Also: your CV says the target zone shifts every 5 seconds, but the code I read re-rolls it once per round (every 15 seconds). Which one is right? Fix the CV or the code, and update this page if needed. -->

---

## Resources

The Vivado project, all four modules, the pin constraints and a ready-to-program bitstream are on GitHub:

**[github.com/harrisoncbrammell/balance-beam](https://github.com/harrisoncbrammell/balance-beam)**

If you have a Nexys A7 or Nexys 7 board, program `game_final.bit` from the repo with Vivado's Hardware Manager and you can play it right away.
