// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "about",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-projects",
          title: "projects",
          description: "the many ways I procrastinate.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
        },{id: "nav-open-source",
          title: "open source",
          description: "Free and Open Source Software is something I strongly believe in and hold close to heart. Below is a curated showcase of my public GitHub work in computer engineering, MRI research, and hardware/software design.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/open-source/";
          },
        },{id: "nav-cv",
          title: "CV",
          description: "Education, research experience, and skills.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{id: "news-i-recently-displayed-my-mri-slicer-vr-game-at-auburn-e-day-teaching-all-ages-k-12-about-medical-imaging-and-sparking-interest-engineering-research-if-you-have-an-meta-quest-check-it-out",
          title: 'I recently displayed my MRI Slicer VR game at Auburn E-Day, teaching all...',
          description: "",
          section: "News",},{id: "news-i-started-my-m-s-in-electrical-and-computer-engineering-at-vanderbilt-university-this-fall",
          title: 'I started my M.S. in Electrical and Computer Engineering at Vanderbilt University this...',
          description: "",
          section: "News",},{id: "news-i-ve-joined-the-low-field-mri-lab-at-the-vanderbilt-university-institute-of-imaging-science-as-a-graduate-researcher-working-on-low-cost-gradient-free-mri-built-around-rf-spatial-encoding",
          title: 'I’ve joined the Low-Field MRI Lab at the Vanderbilt University Institute of Imaging...',
          description: "",
          section: "News",},{id: "projects-555friend-my-first-pcb",
          title: '555friend: My First PCB',
          description: "An educational 555 timer breakout board that cycles through all four operating modes without rewiring anything — designed in KiCad as my very first PCB.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/1_project/";
            },},{id: "projects-hb-823-a-16-bit-cpu-from-the-instruction-set-up",
          title: 'HB-823: a 16-bit CPU from the instruction set up',
          description: "I designed a small 16-bit instruction set and built a single-cycle CPU for it in SystemVerilog, with a testbench for every module and a program-level debugger that decodes each instruction as it runs.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/2_project/";
            },},{id: "projects-balance-beam-a-tilt-controlled-game-in-pure-hardware",
          title: 'Balance Beam: a tilt-controlled game in pure hardware',
          description: "A reflex game for the Nexys FPGA board with no processor at all. An SPI driver reads the on-board accelerometer, and Verilog state machines handle the ball physics, the rounds, and the LED display.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/3_project/";
            },},{id: "projects-aes-128-in-verilog-encryption-on-an-fpga-checked-against-the-standard",
          title: 'AES-128 in Verilog: encryption on an FPGA, checked against the standard',
          description: "A hardware AES-128 encryptor for the Nexys A7, with a UART front end so a PC can send it 16 bytes and get ciphertext back. Verified from the S-box up with Python, testbenches and a live board test.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/4_project/";
            },},{id: "projects-bare-metal-scoreboard-a-microcontroller-program-with-nothing-underneath-it",
          title: 'Bare-Metal Scoreboard: a microcontroller program with nothing underneath it',
          description: "A sports scoreboard written entirely in ARM assembly for the STM32F4 Discovery board. It parses score strings, tallies a season record, and shows everything on four LEDs, with no HAL, no libraries and no operating system.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/5_project/";
            },},{id: "projects-tokenteller-which-tokenizer-is-actually-the-most-efficient",
          title: 'TokenTeller: which tokenizer is actually the most efficient?',
          description: "A small Python package for comparing LLM tokenizers on your own text. I used it to show that the most compact tokenizer changes with the kind of text you feed it.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/6_project/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%63%68%61%72%6C%65%73.%68.%62%72%61%6D%6D%65%6C%6C@%76%61%6E%64%65%72%62%69%6C%74.%65%64%75", "_blank");
        },
      },{
        id: 'social-linkedin',
        title: 'LinkedIn',
        section: 'Socials',
        handler: () => {
          window.open("https://www.linkedin.com/in/charles-brammell", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/harrisoncbrammell", "_blank");
        },
      },{
        id: 'social-orcid',
        title: 'ORCID',
        section: 'Socials',
        handler: () => {
          window.open("https://orcid.org/0009-0002-6051-9069", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
