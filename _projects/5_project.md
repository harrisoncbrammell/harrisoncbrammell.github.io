---
layout: page
title: "Bare-Metal Scoreboard: a microcontroller program with nothing underneath it"
description: A sports scoreboard written entirely in ARM assembly for the STM32F4 Discovery board. It parses score strings, tallies a season record, and shows everything on four LEDs, with no HAL, no libraries and no operating system.
importance: 5
category: hardware
img: assets/img/scoreboard/mode-diagram.svg
github: https://github.com/harrisoncbrammell/bare-metal-score-board
---

This is a microcontroller program with nothing between my code and the chip. The task: give the program two strings of game scores, one for the home team and one for the away team, work out the season's wins, losses and ties, and show it all on the four LEDs of an STM32F411E-DISCO board. The board's blue user button steps between a "show me each game" mode and a "show me the record" mode.

It is written in one assembly file, with no C, no HAL and no vendor libraries. Turning on an LED meant knowing which register to write, at which address, with which bit.

---

## What "bare metal" actually means

On a laptop, a hundred layers of software sit between your code and the hardware. On a microcontroller you can remove all of them. The chip's peripherals (GPIO pins, timers, serial ports) are just **memory-mapped registers**: special addresses where writing a value changes the hardware's behavior and reading one tells you its state.

To blink an LED on this board, three things have to happen, and the program does each one by hand:

1. **Turn on the peripheral's clock.** To save power, the STM32 leaves every peripheral unclocked at boot. The `RCC` clock-control register has one enable bit per GPIO port, and until you set it, writes to that port are silently ignored.
2. **Set the pin's mode.** Each pin has two bits in the port's mode register: `00` for input, `01` for output. The four LEDs are pins PD12 to PD15, so that means setting bits 24 to 31 of `GPIOD->MODER` to `01010101`. The code sets and clears the bits separately (`orr` then `bic`), so it changes only the pins it means to.
3. **Write the output.** Setting a bit in the output data register (`ODR`) drives that pin high. Reading the input data register (`IDR`) tells you whether the button on PA0 is pressed.

Every one of those is a read-modify-write on a fixed address. The constants at the top of the file (`RCC EQU 0x40023800`, `GPIOD EQU 0x40020C00`, and so on) are straight out of the chip's reference manual.

---

## Parsing strings with no standard library

The scores arrive as ASCII strings like `"4,3,..."`. A digit character is its numeric value plus `0x30`, so converting is one subtraction. The parser walks both strings a byte at a time, skips the commas, counts a game for each non-comma character, converts both scores, stores them in arrays, and compares them: greater increments the win counter, less increments the loss counter, equal increments ties. A zero byte ends the string.

That is the entire "parsing" step, and it is a nice reminder that a lot of what high-level languages give you (`int()`, `split()`) is a handful of instructions underneath.

---

## A state machine in a polling loop

There are no interrupts here. The main loop reads the button register over and over. When it sees the button pressed, it advances a mode register:

- **Idle** goes to **Score Mode**
- **Score Mode** goes to **Record Mode**
- **Record Mode** goes back to idle

In **Score Mode** it replays every game: the green LED blinks once per home point, then the blue LED blinks once per away point, with an all-LEDs flash between games. In **Record Mode** it shows wins, losses and ties as binary numbers across the four LEDs (a value is shifted left by 12 so it lands on PD12 to PD15), with a long all-on flash separating the home team from the away team.

The timing comes from a software delay, a loop that counts a register down from a constant chosen so a blink lasts about half a second. It is crude, because the delay depends on the clock speed and on exactly how the instructions are timed, and a hardware timer would be the right tool. But it is the simplest thing that works, and it shows why timers exist.

One detail worth knowing: subroutines call other subroutines, and on ARM the return address lives in the link register. Call a subroutine from inside a subroutine without saving it, and the program returns to the wrong place. The code pushes and pops the link register around nested calls, with a comment on each.

{% include figure.liquid loading="eager" path="assets/img/scoreboard/mode-diagram.svg" class="img-fluid rounded z-depth-1" caption="The program flow and the three register groups it touches." %}

<!-- FIGURE NEEDED: photo or short video of the board showing the score blinks and the binary record display -->

---

## What I would change

- **Single-digit scores only.** The parser treats every character between commas as one digit, so a score of 10 would be read wrongly. Handling multi-digit numbers means accumulating digits until the next comma.
- **The delay is a busy loop.** It wastes the processor and its length changes with the clock. A hardware timer, or the SysTick timer, would fix both.
- **No debouncing, and polling only.** A mechanical button bounces, so a single press can look like several. An interrupt with a debounce timer is the standard answer.
- **Records are limited to 15.** Four LEDs hold four bits, so a count above 15 would spill into the wrong pins.

<!-- TODO (Harrison): add the real story. What was the hardest bug? Did the link-register problem bite you? How did you pick the delay constant (the code comment says about half a second)? Was this for a specific course, and are you comfortable saying so? -->

---

## Resources

The assembly source and the README with the pin map and controls are on GitHub:

**[github.com/harrisoncbrammell/bare-metal-score-board](https://github.com/harrisoncbrammell/bare-metal-score-board)**

To run it you need an STM32F411E-DISCO board and Keil µVision (MDK-ARM). Assemble the file, flash the board, and press the blue button.
