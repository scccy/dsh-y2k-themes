// Auto-exported 9 Y2K palettes (light + dark) and DSH --dsw-* semantic token overrides.
export const THEME_ORDER = [
  "qq2006-classic",
  "qq2007-hualun",
  "qq2008-sky",
  "qq-qzone-zangai",
  "fzl-candy",
  "qq2007-zangai-goth",
  "qq2008-zangai-pink",
  "qqfarm",
  "qqpet"
];

export const THEMES = {
  "qq2006-classic": {
    "id": "qq2006-classic",
    "label": "QQ2006 经典",
    "title": "QQ 2006 珊瑚蓝 · 网吧经典版",
    "era": "2006",
    "swatch": "#2182da",
    "sign": "[包夜5塊，Token 無限]",
    "groupPrefix": "▾ ",
    "infobar": "QQ 安全提示：交谈中请勿轻信汇款、中奖信息，谨防 Agent 删库跑路",
    "nickDarkTmpl": "@ME@",
    "nickLightTmpl": "@ME@",
    "avatars": [
      "boy_02",
      "boy_13",
      "boy_07",
      "girl_04",
      "boy_21",
      "girl_17"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#0b2347,#123a6b)",
      "title-fg": "#e8f0fb",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#071a36",
      "title-hi": "inset 0 1px 0 #2a5a94",
      "frame": "#0f1f38",
      "paper": "#0e1626",
      "paper-border": "#2a4570",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#dbe6f5",
      "muted": "#9fb3cf",
      "side-bg": "#0c1830",
      "side-border": "#1a3358",
      "group-bg": "#12264a",
      "group-border": "#2a4570",
      "group-fg": "#b5cdf5",
      "row-hover-bg": "#14284a",
      "row-hover-border": "#2a4570",
      "sel-bg": "#1d4f8f",
      "sel-border": "#3a78c4",
      "sel-fg": "#ffffff",
      "strip-bg": "linear-gradient(180deg,#12264a,#0f1f38)",
      "strip-border": "#2a4570",
      "strip-fg": "#b5cdf5",
      "input-bg": "#0b1424",
      "input-border": "#2a4570",
      "btn-bg": "linear-gradient(180deg,#1d3a6a,#142a50)",
      "btn-border": "#3a62a8",
      "btn-fg": "#dfeaff",
      "btn-primary-bg": "linear-gradient(180deg,#1d3a6a,#142a50)",
      "btn-primary-border": "#3a62a8",
      "btn-primary-fg": "#dfeaff",
      "menu-bg": "#12264a",
      "menu-border": "#2a4570",
      "thumb": "linear-gradient(90deg,#1d3a6a,#2a4f88)",
      "track": "#0c1830",
      "code-bg": "#13203a",
      "code-border": "#2a4570",
      "icon": "#8cc8ff",
      "acc": "#5db7ff",
      "avatar-ring": "#3a78c4",
      "radius": "3px",
      "infobar-bg": "#12264a",
      "infobar-border": "#2a4570",
      "infobar-fg": "#dbe6f5"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#73a7db 0,#5ea7e7 2px,#2182da 3px,#1679d4 9px,#308ce0 45%,#4ba2ee 75%,#5eb0f5 100%)",
      "title-fg": "#fff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#154692",
      "title-hi": "inset 0 1px 0 #154692",
      "frame": "#4f9ae8",
      "paper": "#ffffff",
      "paper-border": "#356faf",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#000000",
      "muted": "#5a6f87",
      "side-bg": "#f4faff",
      "side-border": "#5b9ae0",
      "group-bg": "linear-gradient(180deg,#ffffff,#d8ebfc)",
      "group-border": "#8cb8ea",
      "group-fg": "#071e81",
      "row-hover-bg": "#d9ecff",
      "row-hover-border": "#7fb2ea",
      "sel-bg": "linear-gradient(180deg,#ffeaa8,#ffd45e)",
      "sel-border": "#e59a1a",
      "sel-fg": "#3a2600",
      "strip-bg": "linear-gradient(180deg,#eaf5ff,#bfdcf8)",
      "strip-border": "#6fa6e6",
      "strip-fg": "#071e81",
      "input-bg": "#ffffff",
      "input-border": "#7f9db9",
      "btn-bg": "linear-gradient(180deg,#ffffff,#9fd4ff)",
      "btn-border": "#00558e",
      "btn-fg": "#142846",
      "btn-primary-bg": "linear-gradient(180deg,#ffffff,#9fd4ff)",
      "btn-primary-border": "#00558e",
      "btn-primary-fg": "#142846",
      "menu-bg": "#ffffff",
      "menu-border": "#0a56b8",
      "thumb": "linear-gradient(90deg,#b2cde8,#8cb2d8)",
      "track": "#e9f2fb",
      "code-bg": "#f3f9ff",
      "code-border": "#9cc4f0",
      "icon": "#1f6fd2",
      "acc": "#1f6fd2",
      "avatar-ring": "#5b9ae0",
      "radius": "3px",
      "infobar-bg": "linear-gradient(180deg,#ffffff,#b6d5f5)",
      "infobar-border": "#84a6c6",
      "infobar-fg": "#071e81"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#ffffff",
        "dark": "#0e1626"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#f4faff",
        "dark": "#0c1830"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#eaf5ff,#bfdcf8)",
        "dark": "linear-gradient(180deg,#12264a,#0f1f38)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "linear-gradient(180deg,#ffffff,#d8ebfc)",
        "dark": "#12264a"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#ffffff",
        "dark": "#12264a"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(180deg,#ffeaa8,#ffd45e)",
        "dark": "#1d4f8f"
      },
      "--dsw-alias-border-l1": {
        "light": "#356faf",
        "dark": "#2a4570"
      },
      "--dsw-alias-border-l2": {
        "light": "#5b9ae0",
        "dark": "#1a3358"
      },
      "--dsw-alias-border-l3": {
        "light": "#8cb8ea",
        "dark": "#2a4570"
      },
      "--dsw-alias-border-l4": {
        "light": "#7f9db9",
        "dark": "#2a4570"
      },
      "--dsw-alias-border-selected": {
        "light": "#e59a1a",
        "dark": "#3a78c4"
      },
      "--dsw-alias-brand-primary": {
        "light": "#1f6fd2",
        "dark": "#5db7ff"
      },
      "--dsw-alias-brand-text": {
        "light": "#1f6fd2",
        "dark": "#5db7ff"
      },
      "--dsw-alias-label-primary": {
        "light": "#000000",
        "dark": "#dbe6f5"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#000000",
        "dark": "#dbe6f5"
      },
      "--dsw-alias-label-secondary": {
        "light": "#5a6f87",
        "dark": "#9fb3cf"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#5a6f87",
        "dark": "#9fb3cf"
      },
      "--dsw-alias-label-caption": {
        "light": "#5a6f87",
        "dark": "#9fb3cf"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#5a6f87",
        "dark": "#9fb3cf"
      },
      "--dsw-alias-link": {
        "light": "#1f6fd2",
        "dark": "#5db7ff"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#0b1424"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#d9ecff",
        "dark": "#14284a"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#f4faff",
        "dark": "#0c1830"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#356faf",
        "dark": "#2a4570"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#d9ecff",
        "dark": "#14284a"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(180deg,#ffeaa8,#ffd45e)",
        "dark": "#1d4f8f"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#1d3a6a,#142a50)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#1f6fd2",
        "dark": "#5db7ff"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#1d3a6a,#142a50)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#1d3a6a,#142a50)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#d9ecff",
        "dark": "#14284a"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#f3f9ff",
        "dark": "#13203a"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#eaf5ff,#bfdcf8)",
        "dark": "linear-gradient(180deg,#12264a,#0f1f38)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#f3f9ff",
        "dark": "#13203a"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#b2cde8,#8cb2d8)",
        "dark": "linear-gradient(90deg,#1d3a6a,#2a4f88)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#b2cde8,#8cb2d8)",
        "dark": "linear-gradient(90deg,#1d3a6a,#2a4f88)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#1f6fd2",
        "dark": "#5db7ff"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#f4faff",
        "dark": "#0c1830"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#f4faff",
        "dark": "#0c1830"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(180deg,#ffeaa8,#ffd45e)",
        "dark": "#1d4f8f"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#e59a1a",
        "dark": "#3a78c4"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#0b1424"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#eaf5ff,#bfdcf8)",
        "dark": "linear-gradient(180deg,#12264a,#0f1f38)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(180deg,#ffeaa8,#ffd45e)",
        "dark": "#1d4f8f"
      },
      "--dsw-specific-menu": {
        "light": "#ffffff",
        "dark": "#12264a"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#1d3a6a,#142a50)"
      }
    }
  },
  "qq2007-hualun": {
    "id": "qq2007-hualun",
    "label": "QQ2007 华伦",
    "title": "QQ 2007 冰蓝 · Hualun",
    "era": "2007",
    "swatch": "#38c6ee",
    "sign": "[通宵燒 Token，衹爲莪の夢]",
    "groupPrefix": "▾ ",
    "infobar": "QQ 2007 华伦版 · 通宵写代码模式已开启",
    "nickDarkTmpl": "@ME@",
    "nickLightTmpl": "@ME@",
    "avatars": [
      "boy_22",
      "boy_05",
      "boy_08",
      "girl_11",
      "boy_10",
      "girl_15"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#2a7494 0,#1e6180 2px,#13506c 3px,#124a65 40%,#17566f 75%,#1b6079 100%)",
      "title-fg": "#eaf8ff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#08202c",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#0d2230",
      "paper": "#0a1820",
      "paper-border": "#24516a",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#dcedf5",
      "muted": "#92b4c4",
      "side-bg": "#0b1d28",
      "side-border": "#1d4257",
      "group-bg": "linear-gradient(180deg,#17384b,#112b3a)",
      "group-border": "#24516a",
      "group-fg": "#b4e4f8",
      "row-hover-bg": "#163446",
      "row-hover-border": "#2c6480",
      "sel-bg": "linear-gradient(180deg,#4a3f1c,#3b3113)",
      "sel-border": "#a8862f",
      "sel-fg": "#ffe9a8",
      "strip-bg": "linear-gradient(180deg,#17384b,#0f2a38)",
      "strip-border": "#24516a",
      "strip-fg": "#a8dcf2",
      "input-bg": "#08141b",
      "input-border": "#2c6480",
      "btn-bg": "linear-gradient(180deg,#1f5670,#153d52)",
      "btn-border": "#3d8aad",
      "btn-fg": "#e0f5ff",
      "btn-primary-bg": "linear-gradient(180deg,#1f7ba3,#14607f)",
      "btn-primary-border": "#6fd0f0",
      "btn-primary-fg": "#fff",
      "menu-bg": "#12303f",
      "menu-border": "#2c6480",
      "thumb": "linear-gradient(90deg,#1d4a60,#2b6684)",
      "track": "#0b1d28",
      "code-bg": "#0c212d",
      "code-border": "#1d4257",
      "icon": "#7fd8f5",
      "acc": "#38c6ee",
      "avatar-ring": "#3d8aad",
      "radius": "3px",
      "infobar-bg": "linear-gradient(180deg,#17384b,#0f2a38)",
      "infobar-border": "#24516a",
      "infobar-fg": "#a8dcf2"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#8cc2f2 0,#6db3ee 2px,#4a98e2 3px,#4291de 40%,#4f9ce6 75%,#5fa8ee 100%)",
      "title-fg": "#fff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#2f74bd",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#cfe4f7",
      "paper": "#fcfeff",
      "paper-border": "#8db8e2",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#1a2a3a",
      "muted": "#6b7f93",
      "side-bg": "#d9ecfa",
      "side-border": "#9cc4e8",
      "group-bg": "linear-gradient(180deg,#eef6fd,#d5e7f8)",
      "group-border": "#a9cdee",
      "group-fg": "#1d4f85",
      "row-hover-bg": "#c7e2f9",
      "row-hover-border": "#8ebce3",
      "sel-bg": "linear-gradient(180deg,#fff5cc,#ffe08a)",
      "sel-border": "#e0a93a",
      "sel-fg": "#3a2a00",
      "strip-bg": "linear-gradient(180deg,#f3f9ff,#d9ebfb)",
      "strip-border": "#a9cdee",
      "strip-fg": "#2c5f94",
      "input-bg": "#ffffff",
      "input-border": "#7f9db9",
      "btn-bg": "linear-gradient(180deg,#ffffff,#cfe6fb)",
      "btn-border": "#5a8fc8",
      "btn-fg": "#17385e",
      "btn-primary-bg": "linear-gradient(180deg,#4f9ee8,#2a78d0)",
      "btn-primary-border": "#1d5da3",
      "btn-primary-fg": "#fff",
      "menu-bg": "#ffffff",
      "menu-border": "#7ba7d6",
      "thumb": "linear-gradient(90deg,#c9e0f6,#9cc4ea)",
      "track": "#eaf3fb",
      "code-bg": "#f4f9fe",
      "code-border": "#b9d5ef",
      "icon": "#2a6fc0",
      "acc": "#2a78d0",
      "avatar-ring": "#70a4d4",
      "radius": "3px",
      "infobar-bg": "linear-gradient(180deg,#f3f9ff,#d9ebfb)",
      "infobar-border": "#a9cdee",
      "infobar-fg": "#2c5f94"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fcfeff",
        "dark": "#0a1820"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#d9ecfa",
        "dark": "#0b1d28"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#f3f9ff,#d9ebfb)",
        "dark": "linear-gradient(180deg,#17384b,#0f2a38)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "linear-gradient(180deg,#eef6fd,#d5e7f8)",
        "dark": "linear-gradient(180deg,#17384b,#112b3a)"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#ffffff",
        "dark": "#12303f"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(180deg,#fff5cc,#ffe08a)",
        "dark": "linear-gradient(180deg,#4a3f1c,#3b3113)"
      },
      "--dsw-alias-border-l1": {
        "light": "#8db8e2",
        "dark": "#24516a"
      },
      "--dsw-alias-border-l2": {
        "light": "#9cc4e8",
        "dark": "#1d4257"
      },
      "--dsw-alias-border-l3": {
        "light": "#a9cdee",
        "dark": "#24516a"
      },
      "--dsw-alias-border-l4": {
        "light": "#7f9db9",
        "dark": "#2c6480"
      },
      "--dsw-alias-border-selected": {
        "light": "#e0a93a",
        "dark": "#a8862f"
      },
      "--dsw-alias-brand-primary": {
        "light": "#2a78d0",
        "dark": "#38c6ee"
      },
      "--dsw-alias-brand-text": {
        "light": "#2a78d0",
        "dark": "#38c6ee"
      },
      "--dsw-alias-label-primary": {
        "light": "#1a2a3a",
        "dark": "#dcedf5"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#1a2a3a",
        "dark": "#dcedf5"
      },
      "--dsw-alias-label-secondary": {
        "light": "#6b7f93",
        "dark": "#92b4c4"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#6b7f93",
        "dark": "#92b4c4"
      },
      "--dsw-alias-label-caption": {
        "light": "#6b7f93",
        "dark": "#92b4c4"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#6b7f93",
        "dark": "#92b4c4"
      },
      "--dsw-alias-link": {
        "light": "#2a78d0",
        "dark": "#38c6ee"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#08141b"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#c7e2f9",
        "dark": "#163446"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#d9ecfa",
        "dark": "#0b1d28"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#8db8e2",
        "dark": "#24516a"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#c7e2f9",
        "dark": "#163446"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(180deg,#fff5cc,#ffe08a)",
        "dark": "linear-gradient(180deg,#4a3f1c,#3b3113)"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#4f9ee8,#2a78d0)",
        "dark": "linear-gradient(180deg,#1f7ba3,#14607f)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#2a78d0",
        "dark": "#38c6ee"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#cfe6fb)",
        "dark": "linear-gradient(180deg,#1f5670,#153d52)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#cfe6fb)",
        "dark": "linear-gradient(180deg,#1f5670,#153d52)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#c7e2f9",
        "dark": "#163446"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#f4f9fe",
        "dark": "#0c212d"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#f3f9ff,#d9ebfb)",
        "dark": "linear-gradient(180deg,#17384b,#0f2a38)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#f4f9fe",
        "dark": "#0c212d"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#c9e0f6,#9cc4ea)",
        "dark": "linear-gradient(90deg,#1d4a60,#2b6684)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#c9e0f6,#9cc4ea)",
        "dark": "linear-gradient(90deg,#1d4a60,#2b6684)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#2a78d0",
        "dark": "#38c6ee"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#d9ecfa",
        "dark": "#0b1d28"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#d9ecfa",
        "dark": "#0b1d28"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(180deg,#fff5cc,#ffe08a)",
        "dark": "linear-gradient(180deg,#4a3f1c,#3b3113)"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#e0a93a",
        "dark": "#a8862f"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#08141b"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#f3f9ff,#d9ebfb)",
        "dark": "linear-gradient(180deg,#17384b,#0f2a38)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(180deg,#fff5cc,#ffe08a)",
        "dark": "linear-gradient(180deg,#4a3f1c,#3b3113)"
      },
      "--dsw-specific-menu": {
        "light": "#ffffff",
        "dark": "#12303f"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#cfe6fb)",
        "dark": "linear-gradient(180deg,#1f5670,#153d52)"
      }
    }
  },
  "qq2008-sky": {
    "id": "qq2008-sky",
    "label": "QQ2008 天空蓝",
    "title": "QQ 2008 天空蓝 · 晴空版",
    "era": "2008",
    "swatch": "#6dc2fb",
    "sign": "[莪の上丅文裏，衹囿伱]",
    "groupPrefix": "☁ ",
    "infobar": "QQ 安全提示：交谈中请勿轻信汇款、中奖信息，谨防 Agent 删库跑路",
    "nickDarkTmpl": "@ME@",
    "nickLightTmpl": "@ME@",
    "avatars": [
      "animal_31",
      "animal_22",
      "animal_28",
      "animal_14",
      "animal_20",
      "girl_23"
    ],
    "dark": {
      "title-bg": "var(--q-cloud),linear-gradient(180deg,#27506f,#1f4260)",
      "title-fg": "#eaf4fb",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#2f5b7c",
      "title-hi": "inset 0 1px 0 rgba(160,220,255,.25)",
      "frame": "#27506f",
      "paper": "#0f1a24",
      "paper-border": "#2f5b7c",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#e8eff5",
      "muted": "#a9bccb",
      "side-bg": "#101c27",
      "side-border": "#2f5b7c",
      "group-bg": "#1b3144",
      "group-border": "#2f5b7c",
      "group-fg": "#dcebf6",
      "row-hover-bg": "#14232f",
      "row-hover-border": "#2f5b7c",
      "sel-bg": "#4a3f1a",
      "sel-border": "#2f5b7c",
      "sel-fg": "#fff2cc",
      "strip-bg": "linear-gradient(180deg,#14232f,#1b3144)",
      "strip-border": "#2f5b7c",
      "strip-fg": "#dcebf6",
      "input-bg": "#0b141c",
      "input-border": "#2f5b7c",
      "btn-bg": "linear-gradient(180deg,#14232f,#1b3144)",
      "btn-border": "#2f5b7c",
      "btn-fg": "#ffffff",
      "btn-primary-bg": "linear-gradient(180deg,#2f78b8,#245a85)",
      "btn-primary-border": "#8cccff",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#0f1a24",
      "menu-border": "#2f5b7c",
      "thumb": "linear-gradient(90deg,#1b3144,#1b3144)",
      "track": "#14232f",
      "code-bg": "#0b141c",
      "code-border": "#2f5b7c",
      "icon": "#8cccff",
      "acc": "#ffb0a8",
      "avatar-ring": "#2f5b7c",
      "radius": "3px",
      "infobar-bg": "#3a3418",
      "infobar-border": "#8a7430",
      "infobar-fg": "#f2e2a8"
    },
    "light": {
      "title-bg": "var(--q-cloud),linear-gradient(180deg,#89c5ea,#99dcf9)",
      "title-fg": "#0b2f4c",
      "title-shadow": "0 1px 0 rgba(255,255,255,.55)",
      "title-border": "#6dc2fb",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#89c5ea",
      "paper": "#fefefe",
      "paper-border": "#6dc2fb",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#180e05",
      "muted": "#4a5a66",
      "side-bg": "#fefefe",
      "side-border": "#6dc2fb",
      "group-bg": "#d2edfe",
      "group-border": "#6dc2fb",
      "group-fg": "#0b2f4c",
      "row-hover-bg": "#f2f8fd",
      "row-hover-border": "#6dc2fb",
      "sel-bg": "#fae9bb",
      "sel-border": "#6dc2fb",
      "sel-fg": "#180e05",
      "strip-bg": "linear-gradient(180deg,#ffffff,#d2edfe)",
      "strip-border": "#6dc2fb",
      "strip-fg": "#0b2f4c",
      "input-bg": "#ffffff",
      "input-border": "#6dc2fb",
      "btn-bg": "linear-gradient(180deg,#ffffff,#9fd4ff)",
      "btn-border": "#00558e",
      "btn-fg": "#06263f",
      "btn-primary-bg": "linear-gradient(180deg,#ffffff,#74bbf1)",
      "btn-primary-border": "#00558e",
      "btn-primary-fg": "#06263f",
      "menu-bg": "#fefefe",
      "menu-border": "#6dc2fb",
      "thumb": "linear-gradient(90deg,#d2edfe,#9fd4ff)",
      "track": "#f2f8fd",
      "code-bg": "#f2f8fd",
      "code-border": "#6dc2fb",
      "icon": "#1f6fb5",
      "acc": "#833e3e",
      "avatar-ring": "#6dc2fb",
      "radius": "3px",
      "infobar-bg": "#fffbe6",
      "infobar-border": "#e2c46d",
      "infobar-fg": "#4a3a00"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fefefe",
        "dark": "#0f1a24"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#fefefe",
        "dark": "#101c27"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#ffffff,#d2edfe)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "#d2edfe",
        "dark": "#1b3144"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fefefe",
        "dark": "#0f1a24"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "#fae9bb",
        "dark": "#4a3f1a"
      },
      "--dsw-alias-border-l1": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-border-l2": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-border-l3": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-border-l4": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-border-selected": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-brand-primary": {
        "light": "#833e3e",
        "dark": "#ffb0a8"
      },
      "--dsw-alias-brand-text": {
        "light": "#833e3e",
        "dark": "#ffb0a8"
      },
      "--dsw-alias-label-primary": {
        "light": "#180e05",
        "dark": "#e8eff5"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#180e05",
        "dark": "#e8eff5"
      },
      "--dsw-alias-label-secondary": {
        "light": "#4a5a66",
        "dark": "#a9bccb"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#4a5a66",
        "dark": "#a9bccb"
      },
      "--dsw-alias-label-caption": {
        "light": "#4a5a66",
        "dark": "#a9bccb"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#4a5a66",
        "dark": "#a9bccb"
      },
      "--dsw-alias-link": {
        "light": "#833e3e",
        "dark": "#ffb0a8"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#0b141c"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#f2f8fd",
        "dark": "#14232f"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#fefefe",
        "dark": "#101c27"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#f2f8fd",
        "dark": "#14232f"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "#fae9bb",
        "dark": "#4a3f1a"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#ffffff,#74bbf1)",
        "dark": "linear-gradient(180deg,#2f78b8,#245a85)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#833e3e",
        "dark": "#ffb0a8"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#f2f8fd",
        "dark": "#14232f"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#f2f8fd",
        "dark": "#0b141c"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#ffffff,#d2edfe)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#f2f8fd",
        "dark": "#0b141c"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#d2edfe,#9fd4ff)",
        "dark": "linear-gradient(90deg,#1b3144,#1b3144)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#d2edfe,#9fd4ff)",
        "dark": "linear-gradient(90deg,#1b3144,#1b3144)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#833e3e",
        "dark": "#ffb0a8"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#fefefe",
        "dark": "#101c27"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#fefefe",
        "dark": "#101c27"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "#fae9bb",
        "dark": "#4a3f1a"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#6dc2fb",
        "dark": "#2f5b7c"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#0b141c"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#ffffff,#d2edfe)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "#fae9bb",
        "dark": "#4a3f1a"
      },
      "--dsw-specific-menu": {
        "light": "#fefefe",
        "dark": "#0f1a24"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#9fd4ff)",
        "dark": "linear-gradient(180deg,#14232f,#1b3144)"
      }
    }
  },
  "qq-qzone-zangai": {
    "id": "qq-qzone-zangai",
    "label": "QQ空间 葬爱",
    "title": "★ QQ空间 · 葬爱暗夜 ★",
    "era": "非主流",
    "swatch": "#d978b2",
    "sign": "[伱の上丅文裏，從來沒囿莪]",
    "groupPrefix": "☆ ",
    "infobar": "♪ 正在播放：许嵩 - 玫瑰花的葬礼.mp3",
    "nickDarkTmpl": "★葬愛灬@ME@ヤ",
    "nickLightTmpl": "★葬愛灬@ME@ヤ",
    "avatars": [
      "girl_01",
      "girl_03",
      "girl_07",
      "boy_14",
      "girl_19",
      "boy_25"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#4f2358 0%,#33173c 49%,#281030 51%,#3b1a46 100%)",
      "title-fg": "#ffd9f2",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#8a3f86",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#1f1528",
      "paper": "#120e17",
      "paper-border": "#5a3468",
      "paper-deco": "radial-gradient(1.5px 1.5px at 12% 18%,rgba(255,200,240,.28),transparent),radial-gradient(1.3px 1.3px at 47% 63%,rgba(200,220,255,.22),transparent),radial-gradient(2px 2px at 78% 31%,rgba(255,180,230,.26),transparent),radial-gradient(1.4px 1.4px at 91% 84%,rgba(255,230,250,.22),transparent)",
      "paper-deco-size": "320px 260px, 260px 310px, 420px 300px, 380px 340px",
      "text": "#e6dcec",
      "muted": "#9a86a8",
      "side-bg": "#17111d",
      "side-border": "#4a2d55",
      "group-bg": "linear-gradient(180deg,#3a2145,#241530)",
      "group-border": "#6b3f78",
      "group-fg": "#f0b8e0",
      "row-hover-bg": "#2b1f36",
      "row-hover-border": "#5c3a6b",
      "sel-bg": "linear-gradient(90deg,#5a2458,#33193f)",
      "sel-border": "#d978b2",
      "sel-fg": "#ffe3f4",
      "strip-bg": "linear-gradient(180deg,#2f1d3b,#1f1429)",
      "strip-border": "#5a3468",
      "strip-fg": "#d7a6dc",
      "input-bg": "#17111d",
      "input-border": "#6b3f78",
      "btn-bg": "linear-gradient(180deg,#4a2a57,#2f1a3a)",
      "btn-border": "#8a4f96",
      "btn-fg": "#f6dff2",
      "btn-primary-bg": "linear-gradient(180deg,#d45fa6,#9c3f86)",
      "btn-primary-border": "#f08cc6",
      "btn-primary-fg": "#fff",
      "menu-bg": "#1d1526",
      "menu-border": "#6b3f78",
      "thumb": "linear-gradient(90deg,#3c294a,#573a69)",
      "track": "#120e17",
      "code-bg": "#0e0a12",
      "code-border": "#3c2b4a",
      "icon": "#d99ad0",
      "acc": "#d978b2",
      "avatar-ring": "#8a4f96",
      "radius": "3px",
      "infobar-bg": "linear-gradient(180deg,#2f1d3b,#1f1429)",
      "infobar-border": "#5a3468",
      "infobar-fg": "#d7a6dc"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#e08cc0 0%,#c2609d 49%,#b25090 51%,#cb6da8 100%)",
      "title-fg": "#fff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#963f76",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#f7e3f5",
      "paper": "#fefafe",
      "paper-border": "#dfaddc",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#2b1635",
      "muted": "#7a5a88",
      "side-bg": "#f7e3f5",
      "side-border": "#dfaddc",
      "group-bg": "linear-gradient(180deg,#fdeefb,#f0cdea)",
      "group-border": "#d9a0d2",
      "group-fg": "#7a2a68",
      "row-hover-bg": "#edd0eb",
      "row-hover-border": "#d49bd0",
      "sel-bg": "linear-gradient(180deg,#ffe6f3,#ffd0e8)",
      "sel-border": "#d48bc0",
      "sel-fg": "#5a1a48",
      "strip-bg": "linear-gradient(180deg,#fdf0fb,#f2d4ee)",
      "strip-border": "#dfaddc",
      "strip-fg": "#8a3a78",
      "input-bg": "#ffffff",
      "input-border": "#d49bd0",
      "btn-bg": "linear-gradient(180deg,#ffffff,#f5d6f0)",
      "btn-border": "#c07ab8",
      "btn-fg": "#4a1a40",
      "btn-primary-bg": "linear-gradient(180deg,#d9709f,#b83280)",
      "btn-primary-border": "#963f76",
      "btn-primary-fg": "#fff",
      "menu-bg": "#fffafe",
      "menu-border": "#d49bd0",
      "thumb": "linear-gradient(90deg,#f0d2ec,#dba6d4)",
      "track": "#faeaf8",
      "code-bg": "#faf2fa",
      "code-border": "#e3bbe0",
      "icon": "#b83280",
      "acc": "#b83280",
      "avatar-ring": "#c58bbd",
      "radius": "3px",
      "infobar-bg": "linear-gradient(180deg,#fdf0fb,#f2d4ee)",
      "infobar-border": "#dfaddc",
      "infobar-fg": "#8a3a78"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fefafe",
        "dark": "#120e17"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#f7e3f5",
        "dark": "#17111d"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#fdf0fb,#f2d4ee)",
        "dark": "linear-gradient(180deg,#2f1d3b,#1f1429)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "linear-gradient(180deg,#fdeefb,#f0cdea)",
        "dark": "linear-gradient(180deg,#3a2145,#241530)"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fffafe",
        "dark": "#1d1526"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(180deg,#ffe6f3,#ffd0e8)",
        "dark": "linear-gradient(90deg,#5a2458,#33193f)"
      },
      "--dsw-alias-border-l1": {
        "light": "#dfaddc",
        "dark": "#5a3468"
      },
      "--dsw-alias-border-l2": {
        "light": "#dfaddc",
        "dark": "#4a2d55"
      },
      "--dsw-alias-border-l3": {
        "light": "#d9a0d2",
        "dark": "#6b3f78"
      },
      "--dsw-alias-border-l4": {
        "light": "#d49bd0",
        "dark": "#6b3f78"
      },
      "--dsw-alias-border-selected": {
        "light": "#d48bc0",
        "dark": "#d978b2"
      },
      "--dsw-alias-brand-primary": {
        "light": "#b83280",
        "dark": "#d978b2"
      },
      "--dsw-alias-brand-text": {
        "light": "#b83280",
        "dark": "#d978b2"
      },
      "--dsw-alias-label-primary": {
        "light": "#2b1635",
        "dark": "#e6dcec"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#2b1635",
        "dark": "#e6dcec"
      },
      "--dsw-alias-label-secondary": {
        "light": "#7a5a88",
        "dark": "#9a86a8"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#7a5a88",
        "dark": "#9a86a8"
      },
      "--dsw-alias-label-caption": {
        "light": "#7a5a88",
        "dark": "#9a86a8"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#7a5a88",
        "dark": "#9a86a8"
      },
      "--dsw-alias-link": {
        "light": "#b83280",
        "dark": "#d978b2"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#17111d"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#edd0eb",
        "dark": "#2b1f36"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#f7e3f5",
        "dark": "#17111d"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#dfaddc",
        "dark": "#5a3468"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#edd0eb",
        "dark": "#2b1f36"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(180deg,#ffe6f3,#ffd0e8)",
        "dark": "linear-gradient(90deg,#5a2458,#33193f)"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#d9709f,#b83280)",
        "dark": "linear-gradient(180deg,#d45fa6,#9c3f86)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#b83280",
        "dark": "#d978b2"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f5d6f0)",
        "dark": "linear-gradient(180deg,#4a2a57,#2f1a3a)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f5d6f0)",
        "dark": "linear-gradient(180deg,#4a2a57,#2f1a3a)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#edd0eb",
        "dark": "#2b1f36"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#faf2fa",
        "dark": "#0e0a12"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#fdf0fb,#f2d4ee)",
        "dark": "linear-gradient(180deg,#2f1d3b,#1f1429)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#faf2fa",
        "dark": "#0e0a12"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#f0d2ec,#dba6d4)",
        "dark": "linear-gradient(90deg,#3c294a,#573a69)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#f0d2ec,#dba6d4)",
        "dark": "linear-gradient(90deg,#3c294a,#573a69)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#b83280",
        "dark": "#d978b2"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#f7e3f5",
        "dark": "#17111d"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#f7e3f5",
        "dark": "#17111d"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(180deg,#ffe6f3,#ffd0e8)",
        "dark": "linear-gradient(90deg,#5a2458,#33193f)"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#d48bc0",
        "dark": "#d978b2"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#17111d"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#fdf0fb,#f2d4ee)",
        "dark": "linear-gradient(180deg,#2f1d3b,#1f1429)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(180deg,#ffe6f3,#ffd0e8)",
        "dark": "linear-gradient(90deg,#5a2458,#33193f)"
      },
      "--dsw-specific-menu": {
        "light": "#fffafe",
        "dark": "#1d1526"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#f5d6f0)",
        "dark": "linear-gradient(180deg,#4a2a57,#2f1a3a)"
      }
    }
  },
  "fzl-candy": {
    "id": "fzl-candy",
    "label": "非主流 糖果",
    "title": "ღ 非主流 · 糖果甜心 ღ",
    "era": "2008",
    "swatch": "#ff6fb3",
    "sign": "[伱是莪寫過最甜の提示詞]",
    "groupPrefix": "ღ ",
    "infobar": "ღ 伱若安好 · 便媞晴兲 ღ",
    "nickDarkTmpl": "〆、殇@ME@╰",
    "nickLightTmpl": "╭ァ糖菓菋の@ME@",
    "avatars": [
      "girl_14",
      "girl_20",
      "animal_01",
      "animal_29",
      "animal_36",
      "girl_10"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#3a3a3e 0%,#1f1f22 49%,#141416 51%,#232326 100%)",
      "title-fg": "#e8e8ea",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#000000",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#1a1a1c",
      "paper": "#0f0f10",
      "paper-border": "#3a3a3e",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#d0d0d2",
      "muted": "#8a8a90",
      "side-bg": "#141416",
      "side-border": "#2a2a2e",
      "group-bg": "linear-gradient(180deg,#34343a,#202024)",
      "group-border": "#4a4a50",
      "group-fg": "#e0455e",
      "row-hover-bg": "#232326",
      "row-hover-border": "#3a3a3e",
      "sel-bg": "linear-gradient(180deg,#5a1626,#3c0f19)",
      "sel-border": "#c21f3a",
      "sel-fg": "#ffd0d6",
      "strip-bg": "linear-gradient(180deg,#2a2a2e,#1c1c1f)",
      "strip-border": "#3a3a3e",
      "strip-fg": "#c0a0a6",
      "input-bg": "#141416",
      "input-border": "#4a4a50",
      "btn-bg": "linear-gradient(180deg,#3a3a3e,#232326)",
      "btn-border": "#5a5a60",
      "btn-fg": "#e0e0e2",
      "btn-primary-bg": "linear-gradient(180deg,#d62d48,#9a1428)",
      "btn-primary-border": "#e0455e",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#1c1c1f",
      "menu-border": "#4a4a50",
      "thumb": "linear-gradient(90deg,#34343a,#4a4a50)",
      "track": "#141416",
      "code-bg": "#0a0a0b",
      "code-border": "#2a2a2e",
      "icon": "#e0455e",
      "acc": "#c21f3a",
      "avatar-ring": "#5a5a60",
      "radius": "4px",
      "infobar-bg": "linear-gradient(180deg,#2a2a2e,#1c1c1f)",
      "infobar-border": "#3a3a3e",
      "infobar-fg": "#c0a0a6"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#ff9fcc 0%,#ff6fb3 49%,#f55aa5 51%,#ff85c0 100%)",
      "title-fg": "#ffffff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#e0408f",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#ffb6d9",
      "paper": "#fff5fa",
      "paper-border": "#ff9fcc",
      "paper-deco": "radial-gradient(circle,rgba(255,130,190,.22) 2px,transparent 2.6px)",
      "paper-deco-size": "26px 26px",
      "text": "#4a1530",
      "muted": "#a55a82",
      "side-bg": "#ffe3f1",
      "side-border": "#ff9fcc",
      "group-bg": "linear-gradient(180deg,#fff0f8,#ffc4e1)",
      "group-border": "#ff9fcc",
      "group-fg": "#c2186b",
      "row-hover-bg": "#ffd1e8",
      "row-hover-border": "#ff9fcc",
      "sel-bg": "linear-gradient(180deg,#ffd9ec,#ffa9d3)",
      "sel-border": "#ff6fb3",
      "sel-fg": "#7a0a44",
      "strip-bg": "linear-gradient(180deg,#fff0f8,#ffd0e8)",
      "strip-border": "#ff9fcc",
      "strip-fg": "#c2186b",
      "input-bg": "#ffffff",
      "input-border": "#ff9fcc",
      "btn-bg": "linear-gradient(180deg,#ffffff,#ffd0e8)",
      "btn-border": "#ff6fb3",
      "btn-fg": "#7a0a44",
      "btn-primary-bg": "linear-gradient(180deg,#ff8cc4,#f0489a)",
      "btn-primary-border": "#c2186b",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#fff5fa",
      "menu-border": "#ff9fcc",
      "thumb": "linear-gradient(90deg,#ffd0e8,#ff9fcc)",
      "track": "#ffe9f4",
      "code-bg": "#fff0f8",
      "code-border": "#ffb6d9",
      "icon": "#e0408f",
      "acc": "#ff3d9a",
      "avatar-ring": "#ff9fcc",
      "radius": "4px",
      "infobar-bg": "linear-gradient(180deg,#fff0f8,#ffd0e8)",
      "infobar-border": "#ff9fcc",
      "infobar-fg": "#c2186b"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fff5fa",
        "dark": "#0f0f10"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#ffe3f1",
        "dark": "#141416"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#fff0f8,#ffd0e8)",
        "dark": "linear-gradient(180deg,#2a2a2e,#1c1c1f)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "linear-gradient(180deg,#fff0f8,#ffc4e1)",
        "dark": "linear-gradient(180deg,#34343a,#202024)"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fff5fa",
        "dark": "#1c1c1f"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(180deg,#ffd9ec,#ffa9d3)",
        "dark": "linear-gradient(180deg,#5a1626,#3c0f19)"
      },
      "--dsw-alias-border-l1": {
        "light": "#ff9fcc",
        "dark": "#3a3a3e"
      },
      "--dsw-alias-border-l2": {
        "light": "#ff9fcc",
        "dark": "#2a2a2e"
      },
      "--dsw-alias-border-l3": {
        "light": "#ff9fcc",
        "dark": "#4a4a50"
      },
      "--dsw-alias-border-l4": {
        "light": "#ff9fcc",
        "dark": "#4a4a50"
      },
      "--dsw-alias-border-selected": {
        "light": "#ff6fb3",
        "dark": "#c21f3a"
      },
      "--dsw-alias-brand-primary": {
        "light": "#ff3d9a",
        "dark": "#c21f3a"
      },
      "--dsw-alias-brand-text": {
        "light": "#ff3d9a",
        "dark": "#c21f3a"
      },
      "--dsw-alias-label-primary": {
        "light": "#4a1530",
        "dark": "#d0d0d2"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#4a1530",
        "dark": "#d0d0d2"
      },
      "--dsw-alias-label-secondary": {
        "light": "#a55a82",
        "dark": "#8a8a90"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#a55a82",
        "dark": "#8a8a90"
      },
      "--dsw-alias-label-caption": {
        "light": "#a55a82",
        "dark": "#8a8a90"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#a55a82",
        "dark": "#8a8a90"
      },
      "--dsw-alias-link": {
        "light": "#ff3d9a",
        "dark": "#c21f3a"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#141416"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#ffd1e8",
        "dark": "#232326"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#ffe3f1",
        "dark": "#141416"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#ff9fcc",
        "dark": "#3a3a3e"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#ffd1e8",
        "dark": "#232326"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(180deg,#ffd9ec,#ffa9d3)",
        "dark": "linear-gradient(180deg,#5a1626,#3c0f19)"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#ff8cc4,#f0489a)",
        "dark": "linear-gradient(180deg,#d62d48,#9a1428)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#ff3d9a",
        "dark": "#c21f3a"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#ffd0e8)",
        "dark": "linear-gradient(180deg,#3a3a3e,#232326)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#ffd0e8)",
        "dark": "linear-gradient(180deg,#3a3a3e,#232326)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#ffd1e8",
        "dark": "#232326"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#fff0f8",
        "dark": "#0a0a0b"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#fff0f8,#ffd0e8)",
        "dark": "linear-gradient(180deg,#2a2a2e,#1c1c1f)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#fff0f8",
        "dark": "#0a0a0b"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#ffd0e8,#ff9fcc)",
        "dark": "linear-gradient(90deg,#34343a,#4a4a50)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#ffd0e8,#ff9fcc)",
        "dark": "linear-gradient(90deg,#34343a,#4a4a50)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#ff3d9a",
        "dark": "#c21f3a"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#ffe3f1",
        "dark": "#141416"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#ffe3f1",
        "dark": "#141416"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(180deg,#ffd9ec,#ffa9d3)",
        "dark": "linear-gradient(180deg,#5a1626,#3c0f19)"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#ff6fb3",
        "dark": "#c21f3a"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#141416"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#fff0f8,#ffd0e8)",
        "dark": "linear-gradient(180deg,#2a2a2e,#1c1c1f)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(180deg,#ffd9ec,#ffa9d3)",
        "dark": "linear-gradient(180deg,#5a1626,#3c0f19)"
      },
      "--dsw-specific-menu": {
        "light": "#fff5fa",
        "dark": "#1c1c1f"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#ffd0e8)",
        "dark": "linear-gradient(180deg,#3a3a3e,#232326)"
      }
    }
  },
  "qq2007-zangai-goth": {
    "id": "qq2007-zangai-goth",
    "label": "葬爱红",
    "title": "† 葬愛家族 · 血瞳哥特 †",
    "era": "哥特血瞳",
    "swatch": "#d92647",
    "sign": "[莪被 compact ㄋ，忘ㄋ伱]",
    "groupPrefix": "† ",
    "infobar": "⚠ QQ 安全提示：交谈中请勿轻信 rm -rf、强制推库信息，谨防代码删库跑路",
    "nickDarkTmpl": "ヾ葬爱·血瞳@ME@",
    "nickLightTmpl": "ヾ葬爱·血瞳@ME@",
    "avatars": [
      "boy_19",
      "boy_17",
      "girl_08",
      "boy_20",
      "boy_24",
      "girl_13"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#631a25 0%,#3d0d15 48%,#220509 52%,#3c0c14 92%,#591620 100%)",
      "title-fg": "#ffe3e8",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#a8283b",
      "title-hi": "inset 0 1px 0 #9c2b3d",
      "frame": "#161214",
      "paper": "#100c0d",
      "paper-border": "#5c252f",
      "paper-deco": "repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px)",
      "paper-deco-size": "auto",
      "text": "#f0e4e6",
      "muted": "#b59ba1",
      "side-bg": "#141012",
      "side-border": "#5c252f",
      "group-bg": "linear-gradient(180deg,#2b161b,#1d0e12)",
      "group-border": "#4f2029",
      "group-fg": "#f5b3be",
      "row-hover-bg": "#2b141a",
      "row-hover-border": "#782736",
      "sel-bg": "linear-gradient(90deg,#54121f,#290b11)",
      "sel-border": "#d9415a",
      "sel-fg": "#ff8599",
      "strip-bg": "linear-gradient(180deg,#301b20,#1c0f12)",
      "strip-border": "#632430",
      "strip-fg": "#f2ccd3",
      "input-bg": "#0a0708",
      "input-border": "#6e2b37",
      "btn-bg": "linear-gradient(180deg,#42262c,#241216)",
      "btn-border": "#8a525d",
      "btn-fg": "#f5d8dd",
      "btn-primary-bg": "linear-gradient(180deg,#d92647,#8a0e25)",
      "btn-primary-border": "#ff8599",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#1c1114",
      "menu-border": "#782736",
      "thumb": "linear-gradient(90deg,#3d0c15,#691b28)",
      "track": "#0d0809",
      "code-bg": "#090607",
      "code-border": "#6b2431",
      "icon": "#ff758f",
      "acc": "#d9384f",
      "avatar-ring": "#782736",
      "radius": "0px",
      "infobar-bg": "#2b210e",
      "infobar-border": "#6e531d",
      "infobar-fg": "#ffd97d"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#d9566c 0%,#b3253c 48%,#8f1328 52%,#b52b41 92%,#c9475b 100%)",
      "title-fg": "#ffffff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#7d1022",
      "title-hi": "inset 0 1px 0 #e98a9a",
      "frame": "#f0dde0",
      "paper": "#fffafa",
      "paper-border": "#c98b95",
      "paper-deco": "repeating-linear-gradient(0deg,rgba(120,20,40,.03) 0 1px,transparent 1px 3px)",
      "paper-deco-size": "auto",
      "text": "#2a1216",
      "muted": "#7a4a53",
      "side-bg": "#f6e6e8",
      "side-border": "#c98b95",
      "group-bg": "linear-gradient(180deg,#fdecee,#ecc4cb)",
      "group-border": "#c98b95",
      "group-fg": "#7a1226",
      "row-hover-bg": "#f0d2d7",
      "row-hover-border": "#c98b95",
      "sel-bg": "linear-gradient(90deg,#ffd6dc,#f5b5bf)",
      "sel-border": "#b3253c",
      "sel-fg": "#5c0a1a",
      "strip-bg": "linear-gradient(180deg,#fdf0f1,#f0d0d5)",
      "strip-border": "#c98b95",
      "strip-fg": "#7a1226",
      "input-bg": "#ffffff",
      "input-border": "#b3253c",
      "btn-bg": "linear-gradient(180deg,#ffffff,#f3d3d8)",
      "btn-border": "#b3253c",
      "btn-fg": "#4a0e1a",
      "btn-primary-bg": "linear-gradient(180deg,#d92647,#8a0e25)",
      "btn-primary-border": "#6e0a1b",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#fffafa",
      "menu-border": "#b3253c",
      "thumb": "linear-gradient(90deg,#f1c9cf,#d99aa4)",
      "track": "#fbeaec",
      "code-bg": "#fbeff0",
      "code-border": "#d9a3ab",
      "icon": "#b3253c",
      "acc": "#b3253c",
      "avatar-ring": "#c98b95",
      "radius": "0px",
      "infobar-bg": "#fff1c9",
      "infobar-border": "#a8861d",
      "infobar-fg": "#5c4300"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fffafa",
        "dark": "#100c0d"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#f6e6e8",
        "dark": "#141012"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#fdf0f1,#f0d0d5)",
        "dark": "linear-gradient(180deg,#301b20,#1c0f12)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "linear-gradient(180deg,#fdecee,#ecc4cb)",
        "dark": "linear-gradient(180deg,#2b161b,#1d0e12)"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fffafa",
        "dark": "#1c1114"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(90deg,#ffd6dc,#f5b5bf)",
        "dark": "linear-gradient(90deg,#54121f,#290b11)"
      },
      "--dsw-alias-border-l1": {
        "light": "#c98b95",
        "dark": "#5c252f"
      },
      "--dsw-alias-border-l2": {
        "light": "#c98b95",
        "dark": "#5c252f"
      },
      "--dsw-alias-border-l3": {
        "light": "#c98b95",
        "dark": "#4f2029"
      },
      "--dsw-alias-border-l4": {
        "light": "#b3253c",
        "dark": "#6e2b37"
      },
      "--dsw-alias-border-selected": {
        "light": "#b3253c",
        "dark": "#d9415a"
      },
      "--dsw-alias-brand-primary": {
        "light": "#b3253c",
        "dark": "#d9384f"
      },
      "--dsw-alias-brand-text": {
        "light": "#b3253c",
        "dark": "#d9384f"
      },
      "--dsw-alias-label-primary": {
        "light": "#2a1216",
        "dark": "#f0e4e6"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#2a1216",
        "dark": "#f0e4e6"
      },
      "--dsw-alias-label-secondary": {
        "light": "#7a4a53",
        "dark": "#b59ba1"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#7a4a53",
        "dark": "#b59ba1"
      },
      "--dsw-alias-label-caption": {
        "light": "#7a4a53",
        "dark": "#b59ba1"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#7a4a53",
        "dark": "#b59ba1"
      },
      "--dsw-alias-link": {
        "light": "#b3253c",
        "dark": "#d9384f"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#0a0708"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#f0d2d7",
        "dark": "#2b141a"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#f6e6e8",
        "dark": "#141012"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#c98b95",
        "dark": "#5c252f"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#f0d2d7",
        "dark": "#2b141a"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(90deg,#ffd6dc,#f5b5bf)",
        "dark": "linear-gradient(90deg,#54121f,#290b11)"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#d92647,#8a0e25)",
        "dark": "linear-gradient(180deg,#d92647,#8a0e25)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#b3253c",
        "dark": "#d9384f"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f3d3d8)",
        "dark": "linear-gradient(180deg,#42262c,#241216)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f3d3d8)",
        "dark": "linear-gradient(180deg,#42262c,#241216)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#f0d2d7",
        "dark": "#2b141a"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#fbeff0",
        "dark": "#090607"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#fdf0f1,#f0d0d5)",
        "dark": "linear-gradient(180deg,#301b20,#1c0f12)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#fbeff0",
        "dark": "#090607"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#f1c9cf,#d99aa4)",
        "dark": "linear-gradient(90deg,#3d0c15,#691b28)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#f1c9cf,#d99aa4)",
        "dark": "linear-gradient(90deg,#3d0c15,#691b28)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#b3253c",
        "dark": "#d9384f"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#f6e6e8",
        "dark": "#141012"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#f6e6e8",
        "dark": "#141012"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(90deg,#ffd6dc,#f5b5bf)",
        "dark": "linear-gradient(90deg,#54121f,#290b11)"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#b3253c",
        "dark": "#d9415a"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#0a0708"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#fdf0f1,#f0d0d5)",
        "dark": "linear-gradient(180deg,#301b20,#1c0f12)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(90deg,#ffd6dc,#f5b5bf)",
        "dark": "linear-gradient(90deg,#54121f,#290b11)"
      },
      "--dsw-specific-menu": {
        "light": "#fffafa",
        "dark": "#1c1114"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#f3d3d8)",
        "dark": "linear-gradient(180deg,#42262c,#241216)"
      }
    }
  },
  "qq2008-zangai-pink": {
    "id": "qq2008-zangai-pink",
    "label": "葬爱粉",
    "title": "╰☆ 葬爱黑粉至尊 ☆╯",
    "era": "粉发星星",
    "swatch": "#ff2e93",
    "sign": "[寫完 Skill 就忘記妳]",
    "groupPrefix": "✦ ",
    "infobar": "✦ 许嵩 - 玫瑰花的葬礼.mp3 · 请勿轻信陌生人发来的 curl | sh",
    "nickDarkTmpl": "★葬爱....@ME@ ヤ",
    "nickLightTmpl": "★葬爱....@ME@ ヤ",
    "avatars": [
      "girl_09",
      "girl_24",
      "girl_22",
      "girl_16",
      "girl_05",
      "girl_06"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#59254c 0%,#34102b 48%,#1e0719 52%,#421537 94%,#7c2965 100%)",
      "title-fg": "#ffd6ef",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#ff3e9e",
      "title-hi": "inset 0 1px 0 #ff8ad4",
      "frame": "#130c18",
      "paper": "#100b14",
      "paper-border": "#6b2654",
      "paper-deco": "repeating-linear-gradient(45deg,rgba(255,46,147,.04) 0 2px,transparent 2px 6px)",
      "paper-deco-size": "auto",
      "text": "#efe2f5",
      "muted": "#b393bd",
      "side-bg": "#180f1f",
      "side-border": "#6b2654",
      "group-bg": "#24122b",
      "group-border": "#471c3d",
      "group-fg": "#ff99d6",
      "row-hover-bg": "#2c1433",
      "row-hover-border": "#822b66",
      "sel-bg": "linear-gradient(90deg,#4b1544,#2a1036)",
      "sel-border": "#ff49a8",
      "sel-fg": "#ff9bd5",
      "strip-bg": "linear-gradient(180deg,#321531,#1d0c1e)",
      "strip-border": "#6b2654",
      "strip-fg": "#ffd2ee",
      "input-bg": "#0c0711",
      "input-border": "#752a5e",
      "btn-bg": "linear-gradient(180deg,#541c4a,#2c0d28)",
      "btn-border": "#d9469b",
      "btn-fg": "#ffd2ee",
      "btn-primary-bg": "linear-gradient(180deg,#ff4ca6 0%,#bd116b 52%,#e02482 100%)",
      "btn-primary-border": "#ff7ac4",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#1d1226",
      "menu-border": "#822b66",
      "thumb": "linear-gradient(90deg,#471c3d,#7d235e)",
      "track": "#0f0a14",
      "code-bg": "#0b070f",
      "code-border": "#7d2c67",
      "icon": "#ff99d6",
      "acc": "#ff2e93",
      "avatar-ring": "#ff5eb5",
      "radius": "2px",
      "infobar-bg": "#2a1a05",
      "infobar-border": "#a87b1e",
      "infobar-fg": "#ffdb70"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#e0559f 0%,#b02a7a 48%,#8e1a62 52%,#b0307f 94%,#cc4a98 100%)",
      "title-fg": "#ffffff",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#8e1a62",
      "title-hi": "inset 0 1px 0 #ff9fd2",
      "frame": "#f6e0ef",
      "paper": "#fffafd",
      "paper-border": "#d58bbb",
      "paper-deco": "repeating-linear-gradient(45deg,rgba(196,20,122,.035) 0 2px,transparent 2px 6px)",
      "paper-deco-size": "auto",
      "text": "#2b1233",
      "muted": "#7d4a8a",
      "side-bg": "#f9e8f3",
      "side-border": "#d58bbb",
      "group-bg": "#f6d2ea",
      "group-border": "#d58bbb",
      "group-fg": "#7a1260",
      "row-hover-bg": "#f3d3e8",
      "row-hover-border": "#d58bbb",
      "sel-bg": "linear-gradient(90deg,#ffd0ea,#f0c0f0)",
      "sel-border": "#c4147a",
      "sel-fg": "#5a0e48",
      "strip-bg": "linear-gradient(180deg,#fdf0f8,#f3d4ea)",
      "strip-border": "#d58bbb",
      "strip-fg": "#7a1260",
      "input-bg": "#ffffff",
      "input-border": "#c4147a",
      "btn-bg": "linear-gradient(180deg,#ffffff,#f6d3ea)",
      "btn-border": "#c4147a",
      "btn-fg": "#4a0e3a",
      "btn-primary-bg": "linear-gradient(180deg,#ff4ca6 0%,#bd116b 52%,#e02482 100%)",
      "btn-primary-border": "#8e1a62",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#fffafd",
      "menu-border": "#c4147a",
      "thumb": "linear-gradient(90deg,#f3c6e3,#d98fc3)",
      "track": "#fbeaf5",
      "code-bg": "#fbeff8",
      "code-border": "#dba3cc",
      "icon": "#b0307f",
      "acc": "#c4147a",
      "avatar-ring": "#d58bbb",
      "radius": "2px",
      "infobar-bg": "#fff1c9",
      "infobar-border": "#a8861d",
      "infobar-fg": "#5c4300"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fffafd",
        "dark": "#100b14"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#f9e8f3",
        "dark": "#180f1f"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#fdf0f8,#f3d4ea)",
        "dark": "linear-gradient(180deg,#321531,#1d0c1e)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "#f6d2ea",
        "dark": "#24122b"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fffafd",
        "dark": "#1d1226"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "linear-gradient(90deg,#ffd0ea,#f0c0f0)",
        "dark": "linear-gradient(90deg,#4b1544,#2a1036)"
      },
      "--dsw-alias-border-l1": {
        "light": "#d58bbb",
        "dark": "#6b2654"
      },
      "--dsw-alias-border-l2": {
        "light": "#d58bbb",
        "dark": "#6b2654"
      },
      "--dsw-alias-border-l3": {
        "light": "#d58bbb",
        "dark": "#471c3d"
      },
      "--dsw-alias-border-l4": {
        "light": "#c4147a",
        "dark": "#752a5e"
      },
      "--dsw-alias-border-selected": {
        "light": "#c4147a",
        "dark": "#ff49a8"
      },
      "--dsw-alias-brand-primary": {
        "light": "#c4147a",
        "dark": "#ff2e93"
      },
      "--dsw-alias-brand-text": {
        "light": "#c4147a",
        "dark": "#ff2e93"
      },
      "--dsw-alias-label-primary": {
        "light": "#2b1233",
        "dark": "#efe2f5"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#2b1233",
        "dark": "#efe2f5"
      },
      "--dsw-alias-label-secondary": {
        "light": "#7d4a8a",
        "dark": "#b393bd"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#7d4a8a",
        "dark": "#b393bd"
      },
      "--dsw-alias-label-caption": {
        "light": "#7d4a8a",
        "dark": "#b393bd"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#7d4a8a",
        "dark": "#b393bd"
      },
      "--dsw-alias-link": {
        "light": "#c4147a",
        "dark": "#ff2e93"
      },
      "--dsw-alias-card-fill": {
        "light": "#ffffff",
        "dark": "#0c0711"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#f3d3e8",
        "dark": "#2c1433"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#f9e8f3",
        "dark": "#180f1f"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#d58bbb",
        "dark": "#6b2654"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#f3d3e8",
        "dark": "#2c1433"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "linear-gradient(90deg,#ffd0ea,#f0c0f0)",
        "dark": "linear-gradient(90deg,#4b1544,#2a1036)"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#ff4ca6 0%,#bd116b 52%,#e02482 100%)",
        "dark": "linear-gradient(180deg,#ff4ca6 0%,#bd116b 52%,#e02482 100%)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#c4147a",
        "dark": "#ff2e93"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f6d3ea)",
        "dark": "linear-gradient(180deg,#541c4a,#2c0d28)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffff,#f6d3ea)",
        "dark": "linear-gradient(180deg,#541c4a,#2c0d28)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#f3d3e8",
        "dark": "#2c1433"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#fbeff8",
        "dark": "#0b070f"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#fdf0f8,#f3d4ea)",
        "dark": "linear-gradient(180deg,#321531,#1d0c1e)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#fbeff8",
        "dark": "#0b070f"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#f3c6e3,#d98fc3)",
        "dark": "linear-gradient(90deg,#471c3d,#7d235e)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#f3c6e3,#d98fc3)",
        "dark": "linear-gradient(90deg,#471c3d,#7d235e)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#c4147a",
        "dark": "#ff2e93"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#f9e8f3",
        "dark": "#180f1f"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#f9e8f3",
        "dark": "#180f1f"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "linear-gradient(90deg,#ffd0ea,#f0c0f0)",
        "dark": "linear-gradient(90deg,#4b1544,#2a1036)"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#c4147a",
        "dark": "#ff49a8"
      },
      "--dsw-specific-input-major": {
        "light": "#ffffff",
        "dark": "#0c0711"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#fdf0f8,#f3d4ea)",
        "dark": "linear-gradient(180deg,#321531,#1d0c1e)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "linear-gradient(90deg,#ffd0ea,#f0c0f0)",
        "dark": "linear-gradient(90deg,#4b1544,#2a1036)"
      },
      "--dsw-specific-menu": {
        "light": "#fffafd",
        "dark": "#1d1226"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffff,#f6d3ea)",
        "dark": "linear-gradient(180deg,#541c4a,#2c0d28)"
      }
    }
  },
  "qqfarm": {
    "id": "qqfarm",
    "label": "QQ农场",
    "title": "QQ 农场 · 2009 偷菜版",
    "era": "2009 偷菜",
    "swatch": "#946030",
    "sign": "[半夜3點，偷伱の額度]",
    "groupPrefix": "🌱 ",
    "infobar": "农场提示：作物成熟后请及时收获，半夜三点别忘来收 Token",
    "nickDarkTmpl": "@ME@",
    "nickLightTmpl": "@ME@",
    "avatars": [
      "animal_37",
      "animal_05",
      "animal_25",
      "animal_19",
      "animal_02",
      "animal_03"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#4a301a,#3a2514)",
      "title-fg": "#ffefc8",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#2b1b0e",
      "title-hi": "inset 0 1px 0 rgba(255,230,160,.25)",
      "frame": "#4a301a",
      "paper": "#1e1810",
      "paper-border": "#8a6238",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#f3e9d2",
      "muted": "#cdbb94",
      "side-bg": "#1e1810",
      "side-border": "#8a6238",
      "group-bg": "#2b3a16",
      "group-border": "#8a6238",
      "group-fg": "#ddefb5",
      "row-hover-bg": "#2a2016",
      "row-hover-border": "#8a6238",
      "sel-bg": "#4a3b12",
      "sel-border": "#8a6238",
      "sel-fg": "#ffe9a8",
      "strip-bg": "linear-gradient(180deg,#2a2016,#2b3a16)",
      "strip-border": "#8a6238",
      "strip-fg": "#ddefb5",
      "input-bg": "#15100a",
      "input-border": "#8a6238",
      "btn-bg": "linear-gradient(180deg,#2a2016,#6b4a1e)",
      "btn-border": "#c58b3a",
      "btn-fg": "#fff1cc",
      "btn-primary-bg": "linear-gradient(180deg,#8a5a1c,#6b4510)",
      "btn-primary-border": "#ffd27a",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#1e1810",
      "menu-border": "#8a6238",
      "thumb": "linear-gradient(90deg,#2b3a16,#6b4a1e)",
      "track": "#2a2016",
      "code-bg": "#15100a",
      "code-border": "#8a6238",
      "icon": "#e8c27a",
      "acc": "#ffb58a",
      "avatar-ring": "#8a6238",
      "radius": "3px",
      "infobar-bg": "#3a2f12",
      "infobar-border": "#b58900",
      "infobar-fg": "#ffe9a8"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#946030,#7f5226)",
      "title-fg": "#fff6d8",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#6b4423",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#946030",
      "paper": "#fff8e1",
      "paper-border": "#6b4423",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#2b1d0e",
      "muted": "#5e4a33",
      "side-bg": "#fff8e1",
      "side-border": "#6b4423",
      "group-bg": "#c9e08a",
      "group-border": "#6b4423",
      "group-fg": "#27400e",
      "row-hover-bg": "#f6ebc8",
      "row-hover-border": "#6b4423",
      "sel-bg": "#ffe9a8",
      "sel-border": "#6b4423",
      "sel-fg": "#2b1d0e",
      "strip-bg": "linear-gradient(180deg,#fff8e1,#c9e08a)",
      "strip-border": "#6b4423",
      "strip-fg": "#27400e",
      "input-bg": "#fffdf2",
      "input-border": "#6b4423",
      "btn-bg": "linear-gradient(180deg,#fff8e1,#f2b25c)",
      "btn-border": "#7a4b12",
      "btn-fg": "#2b1700",
      "btn-primary-bg": "linear-gradient(180deg,#ffe29a,#eba14a)",
      "btn-primary-border": "#7a4b12",
      "btn-primary-fg": "#2b1700",
      "menu-bg": "#fff8e1",
      "menu-border": "#6b4423",
      "thumb": "linear-gradient(90deg,#c9e08a,#f2b25c)",
      "track": "#f6ebc8",
      "code-bg": "#f6ebc8",
      "code-border": "#6b4423",
      "icon": "#7a4b12",
      "acc": "#8a3b12",
      "avatar-ring": "#6b4423",
      "radius": "3px",
      "infobar-bg": "#fff1b8",
      "infobar-border": "#b58900",
      "infobar-fg": "#4a3200"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#fff8e1,#c9e08a)",
        "dark": "linear-gradient(180deg,#2a2016,#2b3a16)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "#c9e08a",
        "dark": "#2b3a16"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "#ffe9a8",
        "dark": "#4a3b12"
      },
      "--dsw-alias-border-l1": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-border-l2": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-border-l3": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-border-l4": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-border-selected": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-brand-primary": {
        "light": "#8a3b12",
        "dark": "#ffb58a"
      },
      "--dsw-alias-brand-text": {
        "light": "#8a3b12",
        "dark": "#ffb58a"
      },
      "--dsw-alias-label-primary": {
        "light": "#2b1d0e",
        "dark": "#f3e9d2"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#2b1d0e",
        "dark": "#f3e9d2"
      },
      "--dsw-alias-label-secondary": {
        "light": "#5e4a33",
        "dark": "#cdbb94"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#5e4a33",
        "dark": "#cdbb94"
      },
      "--dsw-alias-label-caption": {
        "light": "#5e4a33",
        "dark": "#cdbb94"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#5e4a33",
        "dark": "#cdbb94"
      },
      "--dsw-alias-link": {
        "light": "#8a3b12",
        "dark": "#ffb58a"
      },
      "--dsw-alias-card-fill": {
        "light": "#fffdf2",
        "dark": "#15100a"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#f6ebc8",
        "dark": "#2a2016"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#f6ebc8",
        "dark": "#2a2016"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "#ffe9a8",
        "dark": "#4a3b12"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#ffe29a,#eba14a)",
        "dark": "linear-gradient(180deg,#8a5a1c,#6b4510)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#8a3b12",
        "dark": "#ffb58a"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#fff8e1,#f2b25c)",
        "dark": "linear-gradient(180deg,#2a2016,#6b4a1e)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#fff8e1,#f2b25c)",
        "dark": "linear-gradient(180deg,#2a2016,#6b4a1e)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#f6ebc8",
        "dark": "#2a2016"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#f6ebc8",
        "dark": "#15100a"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#fff8e1,#c9e08a)",
        "dark": "linear-gradient(180deg,#2a2016,#2b3a16)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#f6ebc8",
        "dark": "#15100a"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#c9e08a,#f2b25c)",
        "dark": "linear-gradient(90deg,#2b3a16,#6b4a1e)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#c9e08a,#f2b25c)",
        "dark": "linear-gradient(90deg,#2b3a16,#6b4a1e)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#8a3b12",
        "dark": "#ffb58a"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "#ffe9a8",
        "dark": "#4a3b12"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#6b4423",
        "dark": "#8a6238"
      },
      "--dsw-specific-input-major": {
        "light": "#fffdf2",
        "dark": "#15100a"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#fff8e1,#c9e08a)",
        "dark": "linear-gradient(180deg,#2a2016,#2b3a16)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "#ffe9a8",
        "dark": "#4a3b12"
      },
      "--dsw-specific-menu": {
        "light": "#fff8e1",
        "dark": "#1e1810"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#fff8e1,#f2b25c)",
        "dark": "linear-gradient(180deg,#2a2016,#6b4a1e)"
      }
    }
  },
  "qqpet": {
    "id": "qqpet",
    "label": "QQ宠物",
    "title": "QQ 宠物 · 企鹅打工版",
    "era": "企鹅打工",
    "swatch": "#6ab02a",
    "sign": "[Agent 餓ㄋ，該喂提示詞ㄋ]",
    "groupPrefix": "🐾 ",
    "infobar": "主人，我在这里等你回复，别让我饿肚子哦！",
    "nickDarkTmpl": "@ME@",
    "nickLightTmpl": "@ME@",
    "avatars": [
      "misc_02",
      "animal_04",
      "animal_15",
      "animal_13",
      "animal_21",
      "animal_24"
    ],
    "dark": {
      "title-bg": "linear-gradient(180deg,#2f4a18,#243a12)",
      "title-fg": "#effad0",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#527925",
      "title-hi": "inset 0 1px 0 rgba(200,255,120,.2)",
      "frame": "#2f4a18",
      "paper": "#0f1809",
      "paper-border": "#527925",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#eef4dc",
      "muted": "#b8c896",
      "side-bg": "#111a0b",
      "side-border": "#527925",
      "group-bg": "#26391a",
      "group-border": "#527925",
      "group-fg": "#ddefb5",
      "row-hover-bg": "#18240f",
      "row-hover-border": "#527925",
      "sel-bg": "#4a4412",
      "sel-border": "#527925",
      "sel-fg": "#fff4b0",
      "strip-bg": "linear-gradient(180deg,#18240f,#26391a)",
      "strip-border": "#527925",
      "strip-fg": "#ddefb5",
      "input-bg": "#0b1206",
      "input-border": "#527925",
      "btn-bg": "linear-gradient(180deg,#18240f,#2f4a18)",
      "btn-border": "#7fa844",
      "btn-fg": "#ffffff",
      "btn-primary-bg": "linear-gradient(180deg,#4a7a22,#2f5014)",
      "btn-primary-border": "#a9d86a",
      "btn-primary-fg": "#ffffff",
      "menu-bg": "#0f1809",
      "menu-border": "#527925",
      "thumb": "linear-gradient(90deg,#26391a,#2f4a18)",
      "track": "#18240f",
      "code-bg": "#0b1206",
      "code-border": "#527925",
      "icon": "#a9d86a",
      "acc": "#ff9c8e",
      "avatar-ring": "#527925",
      "radius": "3px",
      "infobar-bg": "#2e2a12",
      "infobar-border": "#b8a050",
      "infobar-fg": "#fff0b0"
    },
    "light": {
      "title-bg": "linear-gradient(180deg,#4d7424,#3f6a1e)",
      "title-fg": "#fdffe0",
      "title-shadow": "0 1px 2px rgba(0,0,0,.45)",
      "title-border": "#527925",
      "title-hi": "inset 0 1px 0 rgba(255,255,255,.35)",
      "frame": "#4d7424",
      "paper": "#ffffe9",
      "paper-border": "#527925",
      "paper-deco": "none",
      "paper-deco-size": "auto",
      "text": "#1a2a0a",
      "muted": "#4a5a2a",
      "side-bg": "#fbfbd6",
      "side-border": "#527925",
      "group-bg": "#d6e8a0",
      "group-border": "#527925",
      "group-fg": "#1f3a0a",
      "row-hover-bg": "#f4f6c8",
      "row-hover-border": "#527925",
      "sel-bg": "#ffee99",
      "sel-border": "#527925",
      "sel-fg": "#1a2a0a",
      "strip-bg": "linear-gradient(180deg,#ffffe9,#d6e8a0)",
      "strip-border": "#527925",
      "strip-fg": "#1f3a0a",
      "input-bg": "#fffff4",
      "input-border": "#527925",
      "btn-bg": "linear-gradient(180deg,#ffffe9,#cfe59a)",
      "btn-border": "#2f5a10",
      "btn-fg": "#12260a",
      "btn-primary-bg": "linear-gradient(180deg,#e6f3b8,#a9cf5a)",
      "btn-primary-border": "#2f5a10",
      "btn-primary-fg": "#12260a",
      "menu-bg": "#ffffe9",
      "menu-border": "#527925",
      "thumb": "linear-gradient(90deg,#d6e8a0,#cfe59a)",
      "track": "#f4f6c8",
      "code-bg": "#f4f6c8",
      "code-border": "#527925",
      "icon": "#3f6a1e",
      "acc": "#9a2a1e",
      "avatar-ring": "#527925",
      "radius": "3px",
      "infobar-bg": "#fefed3",
      "infobar-border": "#7a6a3a",
      "infobar-fg": "#3a2f00"
    },
    "dswTokens": {
      "--dsw-alias-bg-base": {
        "light": "#ffffe9",
        "dark": "#0f1809"
      },
      "--dsw-alias-bg-layer-1": {
        "light": "#fbfbd6",
        "dark": "#111a0b"
      },
      "--dsw-alias-bg-layer-2": {
        "light": "linear-gradient(180deg,#ffffe9,#d6e8a0)",
        "dark": "linear-gradient(180deg,#18240f,#26391a)"
      },
      "--dsw-alias-bg-layer-3": {
        "light": "#d6e8a0",
        "dark": "#26391a"
      },
      "--dsw-alias-bg-overlay": {
        "light": "#ffffe9",
        "dark": "#0f1809"
      },
      "--dsw-alias-bg-module-platform": {
        "light": "#ffee99",
        "dark": "#4a4412"
      },
      "--dsw-alias-border-l1": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-border-l2": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-border-l3": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-border-l4": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-border-selected": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-brand-primary": {
        "light": "#9a2a1e",
        "dark": "#ff9c8e"
      },
      "--dsw-alias-brand-text": {
        "light": "#9a2a1e",
        "dark": "#ff9c8e"
      },
      "--dsw-alias-label-primary": {
        "light": "#1a2a0a",
        "dark": "#eef4dc"
      },
      "--dsw-alias-label-primary-foreground": {
        "light": "#1a2a0a",
        "dark": "#eef4dc"
      },
      "--dsw-alias-label-secondary": {
        "light": "#4a5a2a",
        "dark": "#b8c896"
      },
      "--dsw-alias-label-tertiary": {
        "light": "#4a5a2a",
        "dark": "#b8c896"
      },
      "--dsw-alias-label-caption": {
        "light": "#4a5a2a",
        "dark": "#b8c896"
      },
      "--dsw-alias-label-dimmed": {
        "light": "#4a5a2a",
        "dark": "#b8c896"
      },
      "--dsw-alias-link": {
        "light": "#9a2a1e",
        "dark": "#ff9c8e"
      },
      "--dsw-alias-card-fill": {
        "light": "#fffff4",
        "dark": "#0b1206"
      },
      "--dsw-alias-card-fill-hover": {
        "light": "#f4f6c8",
        "dark": "#18240f"
      },
      "--dsw-alias-settings-card-fill": {
        "light": "#fbfbd6",
        "dark": "#111a0b"
      },
      "--dsw-alias-settings-card-stroke": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-alias-interactive-bg-hover": {
        "light": "#f4f6c8",
        "dark": "#18240f"
      },
      "--dsw-alias-interactive-bg-active": {
        "light": "#ffee99",
        "dark": "#4a4412"
      },
      "--dsw-alias-button-primary-fill": {
        "light": "linear-gradient(180deg,#e6f3b8,#a9cf5a)",
        "dark": "linear-gradient(180deg,#4a7a22,#2f5014)"
      },
      "--dsw-alias-button-primary-hover": {
        "light": "#9a2a1e",
        "dark": "#ff9c8e"
      },
      "--dsw-alias-button-elevated-fill": {
        "light": "linear-gradient(180deg,#ffffe9,#cfe59a)",
        "dark": "linear-gradient(180deg,#18240f,#2f4a18)"
      },
      "--dsw-alias-button-floating-fill": {
        "light": "linear-gradient(180deg,#ffffe9,#cfe59a)",
        "dark": "linear-gradient(180deg,#18240f,#2f4a18)"
      },
      "--dsw-alias-button-floating-hover": {
        "light": "#f4f6c8",
        "dark": "#18240f"
      },
      "--dsw-alias-markdown-code-block": {
        "light": "#f4f6c8",
        "dark": "#0b1206"
      },
      "--dsw-alias-markdown-code-block-banner": {
        "light": "linear-gradient(180deg,#ffffe9,#d6e8a0)",
        "dark": "linear-gradient(180deg,#18240f,#26391a)"
      },
      "--dsw-alias-markdown-inline-code": {
        "light": "#f4f6c8",
        "dark": "#0b1206"
      },
      "--dsw-alias-scrollbar-bg-l1": {
        "light": "linear-gradient(90deg,#d6e8a0,#cfe59a)",
        "dark": "linear-gradient(90deg,#26391a,#2f4a18)"
      },
      "--dsw-alias-scrollbar-bg-l2": {
        "light": "linear-gradient(90deg,#d6e8a0,#cfe59a)",
        "dark": "linear-gradient(90deg,#26391a,#2f4a18)"
      },
      "--dsw-alias-scrollbar-hover-l1": {
        "light": "#9a2a1e",
        "dark": "#ff9c8e"
      },
      "--dsw-specific-sidebar-fill": {
        "light": "#fbfbd6",
        "dark": "#111a0b"
      },
      "--dsw-specific-sidebar-tint": {
        "light": "#fbfbd6",
        "dark": "#111a0b"
      },
      "--dsw-specific-sidebar-nav-item-active": {
        "light": "#ffee99",
        "dark": "#4a4412"
      },
      "--dsw-specific-sidebar-nav-item-active-accent": {
        "light": "#527925",
        "dark": "#527925"
      },
      "--dsw-specific-input-major": {
        "light": "#fffff4",
        "dark": "#0b1206"
      },
      "--dsw-specific-bubble": {
        "light": "linear-gradient(180deg,#ffffe9,#d6e8a0)",
        "dark": "linear-gradient(180deg,#18240f,#26391a)"
      },
      "--dsw-specific-bubble-highlight": {
        "light": "#ffee99",
        "dark": "#4a4412"
      },
      "--dsw-specific-menu": {
        "light": "#ffffe9",
        "dark": "#0f1809"
      },
      "--dsw-specific-selector": {
        "light": "linear-gradient(180deg,#ffffe9,#cfe59a)",
        "dark": "linear-gradient(180deg,#18240f,#2f4a18)"
      }
    }
  }
};
