// js/products.js
// ─────────────────────────────────────────────────────────────────────────────
// STAFF GUIDE: To add a product, copy an existing object in the correct array,
// change the id, image path, name, and specs, then save the file and push.
// Images go in: images/galvanized-wire/, images/wire-mesh/, images/barbed-wire/
// ─────────────────────────────────────────────────────────────────────────────

const PRODUCTS = {

  // ── 镀锌丝 / Galvanized Wire ──────────────────────────────────────────────
  galvanized_wire: [
    {
      id: "GW-001",
      image: "images/galvanized-wire/gw-001.jpg",
      name: {
        zh: "软质热镀锌丝",
        en: "Soft Hot-Dip Galvanized Wire",
        ru: "Мягкая проволока горячего цинкования"
      },
      specs: {
        spec_gauge:        { zh: "BWG 8 – 22 (Ø 0.71–4.19 mm)", en: "BWG 8–22 (Ø 0.71–4.19 mm)", ru: "BWG 8–22 (Ø 0.71–4.19 мм)" },
        spec_zinc_coating: { zh: "≥ 40 g/m²", en: "≥ 40 g/m²", ru: "≥ 40 г/м²" },
        spec_tensile:      { zh: "350–500 MPa", en: "350–500 MPa", ru: "350–500 МПа" },
        spec_spool_weight: { zh: "25 kg / 50 kg", en: "25 kg / 50 kg", ru: "25 кг / 50 кг" },
        spec_surface:      { zh: "热镀锌，光亮", en: "Hot-dip galvanized, bright", ru: "Горячее цинкование, блестящая" }
      }
    },
    {
      id: "GW-002",
      image: "images/galvanized-wire/gw-002.jpg",
      name: {
        zh: "硬质热镀锌丝",
        en: "Hard Hot-Dip Galvanized Wire",
        ru: "Твёрдая проволока горячего цинкования"
      },
      specs: {
        spec_gauge:        { zh: "BWG 8 – 18 (Ø 1.24–4.19 mm)", en: "BWG 8–18 (Ø 1.24–4.19 mm)", ru: "BWG 8–18 (Ø 1.24–4.19 мм)" },
        spec_zinc_coating: { zh: "≥ 40 g/m²", en: "≥ 40 g/m²", ru: "≥ 40 г/м²" },
        spec_tensile:      { zh: "550–750 MPa", en: "550–750 MPa", ru: "550–750 МПа" },
        spec_spool_weight: { zh: "50 kg / 100 kg", en: "50 kg / 100 kg", ru: "50 кг / 100 кг" },
        spec_surface:      { zh: "热镀锌，光亮", en: "Hot-dip galvanized, bright", ru: "Горячее цинкование, блестящая" }
      }
    },
    {
      id: "GW-003",
      image: "images/galvanized-wire/gw-003.jpg",
      name: {
        zh: "电镀锌丝",
        en: "Electro-Galvanized Wire",
        ru: "Электрооцинкованная проволока"
      },
      specs: {
        spec_gauge:        { zh: "BWG 16 – 24 (Ø 0.56–1.65 mm)", en: "BWG 16–24 (Ø 0.56–1.65 mm)", ru: "BWG 16–24 (Ø 0.56–1.65 мм)" },
        spec_zinc_coating: { zh: "≥ 10 g/m²", en: "≥ 10 g/m²", ru: "≥ 10 г/м²" },
        spec_tensile:      { zh: "350–500 MPa", en: "350–500 MPa", ru: "350–500 МПа" },
        spec_spool_weight: { zh: "5 kg / 10 kg / 25 kg", en: "5 kg / 10 kg / 25 kg", ru: "5 кг / 10 кг / 25 кг" },
        spec_surface:      { zh: "电镀锌，光滑", en: "Electro-galvanized, smooth", ru: "Электроцинкование, гладкая" }
      }
    },
    {
      id: "GW-004",
      image: "images/galvanized-wire/gw-004.jpg",
      name: {
        zh: "重型镀锌绑扎丝",
        en: "Heavy-Gauge Galvanized Tie Wire",
        ru: "Вязальная проволока усиленного цинкования"
      },
      specs: {
        spec_gauge:        { zh: "BWG 16 – 20 (Ø 0.89–1.65 mm)", en: "BWG 16–20 (Ø 0.89–1.65 mm)", ru: "BWG 16–20 (Ø 0.89–1.65 мм)" },
        spec_zinc_coating: { zh: "≥ 60 g/m²", en: "≥ 60 g/m²", ru: "≥ 60 г/м²" },
        spec_tensile:      { zh: "350–450 MPa", en: "350–450 MPa", ru: "350–450 МПа" },
        spec_spool_weight: { zh: "1 kg / 5 kg / 25 kg", en: "1 kg / 5 kg / 25 kg", ru: "1 кг / 5 кг / 25 кг" },
        spec_surface:      { zh: "热镀锌，高锌层", en: "Hot-dip, heavy zinc coat", ru: "Горячее цинкование, усиленное" }
      }
    },
    {
      id: "GW-005",
      image: "images/galvanized-wire/gw-005.jpg",
      name: {
        zh: "热镀锌低碳退火丝",
        en: "Hot-Dip Galvanized Annealed Low-Carbon Wire",
        ru: "Низкоуглеродистая отожжённая проволока горячего цинкования"
      },
      specs: {
        spec_gauge:        { zh: "BWG 10 – 24 (Ø 0.56–3.40 mm)", en: "BWG 10–24 (Ø 0.56–3.40 mm)", ru: "BWG 10–24 (Ø 0.56–3.40 мм)" },
        spec_zinc_coating: { zh: "45–80 g/m²", en: "45–80 g/m²", ru: "45–80 г/м²" },
        spec_tensile:      { zh: "300–420 MPa", en: "300–420 MPa", ru: "300–420 МПа" },
        spec_spool_weight: { zh: "10 kg / 25 kg / 50 kg", en: "10 kg / 25 kg / 50 kg", ru: "10 кг / 25 кг / 50 кг" },
        spec_surface:      { zh: "热镀锌，软态", en: "Hot-dip galvanized, soft", ru: "Горячее цинкование, мягкая" }
      }
    },
    {
      id: "GW-006",
      image: "images/galvanized-wire/gw-006.jpg",
      name: {
        zh: "热镀锌高锌层围栏丝",
        en: "High-Zinc Hot-Dip Galvanized Fence Wire",
        ru: "Ограждающая проволока горячего цинкования с повышенным слоем цинка"
      },
      specs: {
        spec_gauge:        { zh: "BWG 8 – 14 (Ø 2.11–4.19 mm)", en: "BWG 8–14 (Ø 2.11–4.19 mm)", ru: "BWG 8–14 (Ø 2.11–4.19 мм)" },
        spec_zinc_coating: { zh: "180–260 g/m²", en: "180–260 g/m²", ru: "180–260 г/м²" },
        spec_tensile:      { zh: "400–550 MPa", en: "400–550 MPa", ru: "400–550 МПа" },
        spec_spool_weight: { zh: "50 kg / 100 kg / 250 kg", en: "50 kg / 100 kg / 250 kg", ru: "50 кг / 100 кг / 250 кг" },
        spec_surface:      { zh: "热镀锌，耐腐蚀型", en: "Hot-dip, anti-corrosion grade", ru: "Горячее цинкование, повышенная коррозионная стойкость" }
      }
    },
    {
      id: "GW-007",
      image: "images/galvanized-wire/gw-007.jpg",
      name: {
        zh: "热镀锌葡萄架丝",
        en: "Hot-Dip Galvanized Vineyard Wire",
        ru: "Проволока горячего цинкования для виноградников"
      },
      specs: {
        spec_gauge:        { zh: "BWG 9 – 13 (Ø 2.34–3.76 mm)", en: "BWG 9–13 (Ø 2.34–3.76 mm)", ru: "BWG 9–13 (Ø 2.34–3.76 мм)" },
        spec_zinc_coating: { zh: "200–300 g/m²", en: "200–300 g/m²", ru: "200–300 г/м²" },
        spec_tensile:      { zh: "1150–1450 MPa", en: "1150–1450 MPa", ru: "1150–1450 МПа" },
        spec_spool_weight: { zh: "25 kg / 50 kg", en: "25 kg / 50 kg", ru: "25 кг / 50 кг" },
        spec_surface:      { zh: "热镀锌，高强度", en: "Hot-dip, high tensile", ru: "Горячее цинкование, высокопрочная" }
      }
    },
    {
      id: "GW-008",
      image: "images/galvanized-wire/gw-008.jpg",
      name: {
        zh: "电镀锌细丝",
        en: "Electro-Galvanized Fine Wire",
        ru: "Тонкая электрооцинкованная проволока"
      },
      specs: {
        spec_gauge:        { zh: "BWG 24 – 30 (Ø 0.25–0.56 mm)", en: "BWG 24–30 (Ø 0.25–0.56 mm)", ru: "BWG 24–30 (Ø 0.25–0.56 мм)" },
        spec_zinc_coating: { zh: "8–15 g/m²", en: "8–15 g/m²", ru: "8–15 г/м²" },
        spec_tensile:      { zh: "320–450 MPa", en: "320–450 MPa", ru: "320–450 МПа" },
        spec_spool_weight: { zh: "1 kg / 2 kg / 5 kg", en: "1 kg / 2 kg / 5 kg", ru: "1 кг / 2 кг / 5 кг" },
        spec_surface:      { zh: "电镀锌，亮面", en: "Electro-galvanized, bright finish", ru: "Электроцинкование, блестящая поверхность" }
      }
    },
    {
      id: "GW-009",
      image: "images/galvanized-wire/gw-009.jpg",
      name: {
        zh: "电镀锌钉丝",
        en: "Electro-Galvanized Nail-Making Wire",
        ru: "Электрооцинкованная проволока для изготовления гвоздей"
      },
      specs: {
        spec_gauge:        { zh: "BWG 8 – 16 (Ø 1.65–4.19 mm)", en: "BWG 8–16 (Ø 1.65–4.19 mm)", ru: "BWG 8–16 (Ø 1.65–4.19 мм)" },
        spec_zinc_coating: { zh: "10–25 g/m²", en: "10–25 g/m²", ru: "10–25 г/м²" },
        spec_tensile:      { zh: "550–750 MPa", en: "550–750 MPa", ru: "550–750 МПа" },
        spec_spool_weight: { zh: "25 kg / 50 kg / 100 kg", en: "25 kg / 50 kg / 100 kg", ru: "25 кг / 50 кг / 100 кг" },
        spec_surface:      { zh: "电镀锌，硬态", en: "Electro-galvanized, hard", ru: "Электроцинкование, твёрдая" }
      }
    },
    {
      id: "GW-010",
      image: "images/galvanized-wire/gw-010.jpg",
      name: {
        zh: "电镀锌捆扎丝（小卷）",
        en: "Electro-Galvanized Small Coil Tie Wire",
        ru: "Электрооцинкованная вязальная проволока (малые бухты)"
      },
      specs: {
        spec_gauge:        { zh: "BWG 18 – 24 (Ø 0.56–1.24 mm)", en: "BWG 18–24 (Ø 0.56–1.24 mm)", ru: "BWG 18–24 (Ø 0.56–1.24 мм)" },
        spec_zinc_coating: { zh: "8–20 g/m²", en: "8–20 g/m²", ru: "8–20 г/м²" },
        spec_tensile:      { zh: "350–500 MPa", en: "350–500 MPa", ru: "350–500 МПа" },
        spec_spool_weight: { zh: "0.5 kg / 1 kg / 2 kg", en: "0.5 kg / 1 kg / 2 kg", ru: "0.5 кг / 1 кг / 2 кг" },
        spec_surface:      { zh: "电镀锌，光滑", en: "Electro-galvanized, smooth", ru: "Электроцинкование, гладкая" }
      }
    }
  ],

  // ── 丝网 / Wire Mesh ──────────────────────────────────────────────────────
  wire_mesh: [
    {
      id: "WM-001",
      image: "images/wire-mesh/wm-001.jpg",
      name: {
        zh: "电焊网（镀锌）",
        en: "Galvanized Welded Wire Mesh",
        ru: "Оцинкованная сварная сетка"
      },
      specs: {
        spec_mesh_type:  { zh: "电焊网", en: "Welded mesh", ru: "Сварная сетка" },
        spec_mesh_size:  { zh: "12.7×12.7 mm – 100×100 mm", en: "12.7×12.7 mm – 100×100 mm", ru: "12.7×12.7 мм – 100×100 мм" },
        spec_wire_dia:   { zh: "Ø 0.9 – 3.0 mm", en: "Ø 0.9–3.0 mm", ru: "Ø 0.9–3.0 мм" },
        spec_roll_width: { zh: "0.5 m – 2.4 m", en: "0.5 m – 2.4 m", ru: "0.5 м – 2.4 м" },
        spec_roll_length:{ zh: "15 m / 30 m", en: "15 m / 30 m", ru: "15 м / 30 м" }
      }
    },
    {
      id: "WM-002",
      image: "images/wire-mesh/wm-002.jpg",
      name: {
        zh: "六角网（鸡笼网）",
        en: "Hexagonal Wire Mesh (Chicken Wire)",
        ru: "Шестиугольная сетка (рабица)"
      },
      specs: {
        spec_mesh_type:  { zh: "六角编织网", en: "Hexagonal woven", ru: "Шестиугольная плетёная" },
        spec_mesh_size:  { zh: "13 mm / 25 mm / 50 mm", en: "13 mm / 25 mm / 50 mm", ru: "13 мм / 25 мм / 50 мм" },
        spec_wire_dia:   { zh: "Ø 0.4 – 1.2 mm", en: "Ø 0.4–1.2 mm", ru: "Ø 0.4–1.2 мм" },
        spec_roll_width: { zh: "0.5 m – 2.0 m", en: "0.5 m – 2.0 m", ru: "0.5 м – 2.0 м" },
        spec_roll_length:{ zh: "10 m / 25 m / 50 m", en: "10 m / 25 m / 50 m", ru: "10 м / 25 м / 50 м" }
      }
    },
    {
      id: "WM-003",
      image: "images/wire-mesh/wm-003.jpg",
      name: {
        zh: "菱形网（铁丝网）",
        en: "Chain Link Fence",
        ru: "Сетка-рабица (ромбическая)"
      },
      specs: {
        spec_mesh_type:  { zh: "菱形编织网", en: "Diamond woven", ru: "Ромбическая плетёная" },
        spec_mesh_size:  { zh: "25 mm / 40 mm / 50 mm / 60 mm", en: "25 / 40 / 50 / 60 mm", ru: "25 / 40 / 50 / 60 мм" },
        spec_wire_dia:   { zh: "Ø 1.6 – 3.0 mm", en: "Ø 1.6–3.0 mm", ru: "Ø 1.6–3.0 мм" },
        spec_roll_width: { zh: "1.0 m – 3.0 m", en: "1.0 m – 3.0 m", ru: "1.0 м – 3.0 м" },
        spec_roll_length:{ zh: "10 m / 15 m / 20 m", en: "10 m / 15 m / 20 m", ru: "10 м / 15 м / 20 м" }
      }
    },
    {
      id: "WM-004",
      image: "images/wire-mesh/wm-004.jpg",
      name: {
        zh: "重型电焊网（浸塑）",
        en: "PVC-Coated Welded Wire Mesh",
        ru: "Сварная сетка с ПВХ покрытием"
      },
      specs: {
        spec_mesh_type:  { zh: "电焊网 + 浸塑", en: "Welded + PVC coated", ru: "Сварная + ПВХ покрытие" },
        spec_mesh_size:  { zh: "25×25 mm – 75×75 mm", en: "25×25 mm – 75×75 mm", ru: "25×25 мм – 75×75 мм" },
        spec_wire_dia:   { zh: "Ø 1.5 – 3.0 mm（含塑层）", en: "Ø 1.5–3.0 mm (incl. PVC)", ru: "Ø 1.5–3.0 мм (с ПВХ)" },
        spec_roll_width: { zh: "0.5 m – 2.0 m", en: "0.5 m – 2.0 m", ru: "0.5 м – 2.0 м" },
        spec_roll_length:{ zh: "15 m / 30 m", en: "15 m / 30 m", ru: "15 м / 30 м" }
      }
    }
  ],

  // ── 刺丝/刺绳 / Barbed Wire & Razor Wire ─────────────────────────────────
  barbed_wire: [
    {
      id: "BW-001",
      image: "images/barbed-wire/bw-001.jpg",
      name: {
        zh: "传统双股刺铁丝",
        en: "Traditional Double-Strand Barbed Wire",
        ru: "Традиционная двухниточная колючая проволока"
      },
      specs: {
        spec_strand_type:  { zh: "双股绞合", en: "Double-strand twisted", ru: "Двухниточная скрученная" },
        spec_wire_dia:     { zh: "Ø 1.6 / 2.0 / 2.5 mm", en: "Ø 1.6 / 2.0 / 2.5 mm", ru: "Ø 1.6 / 2.0 / 2.5 мм" },
        spec_barb_spacing: { zh: "75 mm / 100 mm", en: "75 mm / 100 mm", ru: "75 мм / 100 мм" },
        spec_barb_length:  { zh: "12 mm / 16 mm", en: "12 mm / 16 mm", ru: "12 мм / 16 мм" },
        spec_weight_roll:  { zh: "25 kg / 50 kg（约400–500 m）", en: "25 kg / 50 kg (~400–500 m)", ru: "25 кг / 50 кг (~400–500 м)" }
      }
    },
    {
      id: "BW-002",
      image: "images/barbed-wire/bw-002.jpg",
      name: {
        zh: "单股刺铁丝",
        en: "Single-Strand Barbed Wire",
        ru: "Однониточная колючая проволока"
      },
      specs: {
        spec_strand_type:  { zh: "单股", en: "Single-strand", ru: "Однониточная" },
        spec_wire_dia:     { zh: "Ø 2.0 / 2.5 mm", en: "Ø 2.0 / 2.5 mm", ru: "Ø 2.0 / 2.5 мм" },
        spec_barb_spacing: { zh: "75 mm / 100 mm", en: "75 mm / 100 mm", ru: "75 мм / 100 мм" },
        spec_barb_length:  { zh: "12 mm", en: "12 mm", ru: "12 мм" },
        spec_weight_roll:  { zh: "25 kg（约500 m）", en: "25 kg (~500 m)", ru: "25 кг (~500 м)" }
      }
    },
    {
      id: "BW-003",
      image: "images/barbed-wire/bw-003.jpg",
      name: {
        zh: "BTO-22 刀片刺绳",
        en: "BTO-22 Razor Wire Coil",
        ru: "Спираль из колючей ленты BTO-22"
      },
      specs: {
        spec_strand_type:  { zh: "单芯刀片刺绳", en: "Single-core razor wire", ru: "Одноосевая режущая лента" },
        spec_coil_dia:     { zh: "450 mm / 500 mm / 600 mm / 700 mm", en: "450 / 500 / 600 / 700 mm", ru: "450 / 500 / 600 / 700 мм" },
        spec_barb_spacing: { zh: "22 mm", en: "22 mm", ru: "22 мм" },
        spec_barb_length:  { zh: "22 mm", en: "22 mm", ru: "22 мм" },
        spec_weight_roll:  { zh: "约 8–15 kg/卷", en: "~8–15 kg/coil", ru: "~8–15 кг/спираль" }
      }
    },
    {
      id: "BW-004",
      image: "images/barbed-wire/bw-004.jpg",
      name: {
        zh: "CBT-65 双芯刀片刺绳",
        en: "CBT-65 Concertina Razor Wire",
        ru: "Концертина CBT-65 (двухосевая)"
      },
      specs: {
        spec_strand_type:  { zh: "双芯刀片刺绳", en: "Double-core concertina", ru: "Двухосевая концертина" },
        spec_coil_dia:     { zh: "500 mm / 600 mm / 700 mm / 900 mm", en: "500 / 600 / 700 / 900 mm", ru: "500 / 600 / 700 / 900 мм" },
        spec_barb_spacing: { zh: "65 mm", en: "65 mm", ru: "65 мм" },
        spec_barb_length:  { zh: "65 mm", en: "65 mm", ru: "65 мм" },
        spec_weight_roll:  { zh: "约 15–25 kg/卷", en: "~15–25 kg/coil", ru: "~15–25 кг/спираль" }
      }
    }
  ]
};
