/**
 * Pinouts copied from the makers' own manuals, pin by pin, so that picking an
 * ECU or a sensor fills its table the way the manual has it. Each says where
 * it came from; nothing here is guessed: what a manual did not give is left out.
 */
import type { PinRole } from "./parts";

export interface EcuPinout {
  id: string;
  brand: string;
  model: string;
  /** which plug of the unit, and how many ways */
  connector: string;
  /** the manual it was copied from */
  source: string;
  /** pin, function, wire colour of the maker's own harness ("" when it has none) */
  pins: readonly (readonly [pin: string, func: string, color: string])[];
  /** what the user should still check before relying on it */
  caveat?: string;
}

export const ECU_PINOUTS: readonly EcuPinout[] = [
  {
    id: "fueltech-ft450-a",
    brand: "FuelTech",
    model: "FT450",
    connector: "A · 26 vias",
    source: "https://files.fueltech.net/manuals/FT450_FT550_FT550LITE_FT600.pdf",
    pins: [
      ["1", "Saída azul 1 (injetor)", "Azul 1"],
      ["2", "Saída azul 2 (injetor)", "Azul 2"],
      ["3", "Saída azul 3 (injetor / conta-giros)", "Azul 3"],
      ["4", "Saída azul 4 (injetor)", "Azul 4"],
      ["5", "Saída azul 5 (injetor / lenta PWM / VVT)", "Azul 5"],
      ["6", "Saída azul 6 (injetor / 5ª ignição / conta-giros)", "Azul 6"],
      ["7", "Negativo de potência (direto na bateria)", "Preto/branco"],
      ["8", "Saída cinza 1 (ignição)", "Cinza 1"],
      ["9", "Saída cinza 2 (ignição)", "Cinza 2"],
      ["10", "Saída cinza 3 (ignição)", "Cinza 3"],
      ["11", "Saída cinza 4 (ignição / conta-giros)", "Cinza 4"],
      ["12", "Negativo de bateria (direto, sem chassi)", "Preto"],
      ["13", "12V do relé principal (pino 87)", "Vermelho"],
      ["14", "Saída 5V dos sensores", "Verde/vermelho"],
      ["15", "CAN A (−)", "Amarelo/azul"],
      ["16", "CAN A (+)", "Branco/vermelho"],
      ["17", "Entrada do sensor de fase", "Branco do cabo blindado"],
      ["18", "Referência do sensor de rotação indutivo", "Branco do cabo blindado preto"],
      ["19", "Sinal de rotação", "Vermelho do cabo blindado preto"],
      ["20", "Entrada de sensor 1", "Branco 1"],
      ["21", "Entrada de sensor 2", "Branco 2"],
      ["22", "Entrada de sensor 3", "Branco 3"],
      ["23", "Entrada de sensor 4", "Branco 4"],
      ["24", "Entrada de sensor 5", "Branco 5"],
      ["25", "Entrada de sensor 6", "Branco 6"],
      ["26", "Entrada de sensor 7", "Branco 7"],
    ],
  },
  {
    id: "fueltech-ft300",
    brand: "FuelTech",
    model: "FT300 / FT250",
    connector: "main · 24 vias",
    source: "https://files.fueltech.com.br/manual/Portugues/FT250-FT300.pdf",
    pins: [
      ["1", "Saída de conta-giros", "Verde"],
      ["2", "Saída auxiliar 3", "Amarelo 3"],
      ["3", "Sensor de temperatura do ar", "Branco/azul"],
      ["4", "Saída auxiliar 2", "Amarelo 2"],
      ["5", "Pressão de combustível/óleo ou sonda", "Branco"],
      ["6", "Saída auxiliar 1", "Amarelo 1"],
      ["7", "Sensor de temperatura do motor", "Rosa"],
      ["8", "Saída auxiliar 4", "Amarelo 4"],
      ["9", "Pressão de combustível/óleo ou 2-step (negativo)", "Azul"],
      ["10", "Saída de ignição E", "Cinza E"],
      ["11", "Sinal do TPS", "Laranja"],
      ["12", "Saída de ignição D", "Cinza D"],
      ["13", "Saída do sinal do MAP (datalogger)", "Amarelo/vermelho"],
      ["14", "Saída de ignição C", "Cinza C"],
      ["15", "Sensor de fase (ou grampo MAP/MAF na FT250)", "Verde/amarelo"],
      ["16", "Saída de ignição B", "Cinza B"],
      ["17", "Sinal de rotação", "Cabo blindado"],
      ["18", "Saída de ignição A", "Cinza A"],
      ["19", "Negativo de bateria (direto, sem emenda)", "Preto"],
      ["20", "5V dos sensores", "Verde/vermelho"],
      ["21", "12V pós-chave (pino 87 do relé)", "Vermelho"],
      ["22", "Negativo de potência (direto na bateria)", "Preto/branco"],
      ["23", "Negativo da bancada B de injetores", "Marrom"],
      ["24", "Negativo da bancada A de injetores", "Lilás"],
    ],
  },
  {
    id: "octtane-t1-g3",
    brand: "Octtane",
    model: "T1 / T1S G3",
    connector: "main · 35 vias",
    source:
      "https://downloads.octtane.com.br/manuais/T1/manual_injecao_programavel__t1_t1s_g3_octtaneRev0.pdf",
    pins: [
      ["1", "Negativo de potência (negativo da bateria)", "Preto/branco"],
      ["2", "Injetor 1", "Azul/vermelho"],
      ["3", "Injetor 2", "Azul/laranja"],
      ["4", "Injetor 3", "Azul/amarelo"],
      ["5", "Injetor 4", "Azul"],
      ["6", "Saída auxiliar 1", "Amarelo/vermelho"],
      ["7", "Saída auxiliar 2", "Amarelo/laranja"],
      ["8", "Saída auxiliar 3", "Amarelo"],
      ["9", "Saída auxiliar 4", "Amarelo/verde"],
      ["10", "Ignição 3", "Cinza/amarelo"],
      ["11", "Ignição 4", "Cinza/verde"],
      ["12", "Saída auxiliar 7", "Amarelo/cinza"],
      ["13", "Negativo (bateria)", "Preto"],
      ["14", "5V", "Lilás"],
      ["15", "Entrada auxiliar 3", "Branco/amarelo"],
      ["16", "Entrada auxiliar 1", "Branco/vermelho"],
      ["17", "Entrada auxiliar 6", "Branco/lilás"],
      ["18", "Entrada auxiliar 7", "Branco/cinza"],
      ["19", "Entrada auxiliar 8", "Branco"],
      ["20", "Entrada auxiliar 9", "Branco/preto"],
      ["21", "Ignição 1", "Cinza/vermelho"],
      ["22", "Ignição 2", "Cinza/laranja"],
      ["23", "Saída auxiliar 8", "Amarelo/branco"],
      ["24", "12V pós-chave", "Vermelho"],
      ["25", "Sinal de rotação", "Vermelho do cabo blindado"],
      ["26", "Negativo do sinal de rotação", "Branco do cabo blindado"],
      ["27", "Entrada auxiliar 4", "Branco/azul"],
      ["28", "Entrada auxiliar 2", "Branco/laranja"],
      ["29", "Entrada auxiliar 5", "Branco/verde"],
      ["30", "Entrada auxiliar 10", "Verde"],
      ["31", "Sinal do TPS (pedal)", "Verde/cinza"],
      ["32", "CAN H", "Verde/vermelho"],
      ["33", "CAN L", "Verde/preto"],
      ["34", "Saída auxiliar 5", "Amarelo/azul"],
      ["35", "Saída auxiliar 6", "Amarelo/lilás"],
    ],
    caveat: "Pinagem da geração G3. Para a T1 G1/G2, confira no manual da sua central.",
  },
  {
    id: "megasquirt-ms3x",
    brand: "MegaSquirt",
    model: "MS3X (placa de expansão)",
    connector: "DB37 de cima · 37 vias",
    source: "https://diyautotune.com/products/MS3X-Hrn",
    pins: [
      ["1", "Injetor G", "Branco/azul escuro"],
      ["2", "Terra", "Preto"],
      ["3", "Terra", "Preto"],
      ["4", "Injetor F", "Branco/verde escuro"],
      ["5", "Entrada flex", "Laranja"],
      ["6", "Controle de boost", "Verde claro/vermelho"],
      ["7", "Injetor E", "Branco/vermelho"],
      ["8", "Terra", "Preto"],
      ["9", "Válvula de lenta", "Verde claro/rosa"],
      ["10", "Injetor D", "Branco/rosa"],
      ["11", "Entrada de launch", "Cinza/vermelho"],
      ["12", "Terra", "Preto"],
      ["13", "Injetor C", "Branco/verde claro"],
      ["14", "Ignição A", "Amarelo"],
      ["15", "Ignição C", "Amarelo/verde claro"],
      ["16", "Injetor B", "Branco/laranja"],
      ["17", "Terra", "Preto"],
      ["18", "Ignição G", "Amarelo/azul escuro"],
      ["19", "Injetor A", "Branco"],
      ["20", "Injetor H", "Branco/roxo"],
      ["21", "ADC reserva", "Azul claro"],
      ["22", "Sonda 2 (EGO2)", "Azul claro/azul escuro"],
      ["23", "MAP externo", "Azul claro/vermelho"],
      ["24", "Nitro saída 1", "Verde claro"],
      ["25", "Nitro saída 2", "Verde claro/azul escuro"],
      ["26", "Saída de conta-giros", "Verde claro/laranja"],
      ["27", "VVT", "Verde claro/verde escuro"],
      ["28", "Entrada table switch", "Cinza/roxo"],
      ["29", "Entrada de nitro", "Cinza/azul escuro"],
      ["30", "Entrada de datalog", "Cinza"],
      ["31", "Saída lógica PT4", "Roxo"],
      ["32", "Entrada de fase (cam)", "Verde escuro"],
      ["33", "Ignição B", "Amarelo/laranja"],
      ["34", "Ignição D", "Amarelo/rosa"],
      ["35", "Ignição E", "Amarelo/vermelho"],
      ["36", "Ignição F", "Amarelo/verde escuro"],
      ["37", "Ignição H", "Amarelo/roxo"],
    ],
    caveat: "MS3X da DIYAutoTune (DB37). Versões nacionais com outro conector têm outra pinagem.",
  },
  {
    id: "protune-pr440",
    brand: "Pro Tune",
    model: "PR440 / PR440 Drag",
    connector: "principal · 48 vias",
    source: "Manual Pro Tune PR330/PR440/PR660, tabela 2.2.2",
    pins: [
      ["L2", "Terra dos sensores", ""],
      ["K3", "5V dos sensores (SENSOR 5V)", ""],
      ["L3", "Terra de potência", ""],
      ["L4", "Terra de potência", ""],
      ["M4", "12V (+12V_SWITCH)", ""],
      ["F4", "Rotação + (cabo CKP)", ""],
      ["G4", "Rotação − (cabo CKP)", ""],
      ["H4", "Fase + (cabo CMP)", ""],
      ["J4", "Fase − (cabo CMP)", ""],
      ["A1", "Injetor 1 (INJ_1)", ""],
      ["B1", "Injetor 2 (INJ_2)", ""],
      ["C1", "Injetor 3 (INJ_3)", ""],
      ["D1", "Injetor 4 (INJ_4)", ""],
      ["H1", "Ignição 1 (IGN_1)", ""],
      ["J1", "Ignição 2 (IGN_2)", ""],
      ["K1", "Ignição 3 (IGN_3)", ""],
      ["H2", "Ignição 4 (IGN_4)", ""],
      ["C2", "Entrada auxiliar 1 (IN_1)", ""],
      ["D2", "Entrada auxiliar 2 (IN_2)", ""],
      ["E2", "Entrada auxiliar 3 (IN_3)", ""],
      ["F2", "Entrada auxiliar 4 (IN_4)", ""],
      ["G2", "Entrada auxiliar 5 (IN_5)", ""],
      ["G3", "Entrada auxiliar 6 (IN_6)", ""],
      ["F3", "Entrada auxiliar 7 (IN_7)", ""],
      ["H3", "Entrada auxiliar 8 (IN_8)", ""],
      ["J3", "Entrada auxiliar 9 (IN_9)", ""],
      ["E4", "Entrada digital 2 (DIG_IN2)", ""],
      ["G1", "Saída auxiliar 1 (OUT_1)", ""],
      ["F1", "Saída auxiliar 2 (OUT_2)", ""],
      ["E1", "Saída auxiliar 3 (OUT_3)", ""],
      ["L1", "Motor da borboleta + (ETC+)", ""],
      ["M1", "Motor da borboleta − (ETC−)", ""],
      ["M3", "Saída auxiliar 6 (OUT_6)", ""],
      ["K4", "Relé principal (OUT_MAIN_RELAY)", ""],
      ["A3", "Sonda: aquecimento − (LAMBDA1_HT−)", ""],
      ["B3", "Sonda: referência (LAMBDA1_SENSOR REF)", ""],
      ["C3", "Sonda: calibração (LAMBDA1_RCAL)", ""],
      ["D3", "Sonda: corrente de bomba (LAMBDA1_IP)", ""],
      ["E3", "Sonda: célula Nernst", ""],
      ["A2", "CAN Pro Tune baixo (CAN_LOW)", ""],
      ["B2", "CAN Pro Tune alto (CAN_HIGH)", ""],
    ],
    caveat: "Só os pinos que a tabela do manual lista; as cores do pré-chicote vêm impressas nos fios.",
  },
];

/** A real sensor's pins, for one family of parts drawn the same way. */
export interface SensorPinout {
  id: string;
  /** the parts it applies to */
  parts: readonly string[];
  name: string;
  pins: readonly (readonly [pin: string, role: PinRole])[];
  source: string;
}

const OCT = "Manual Octtane T1/L1 (tabelas de TPS e de rotação)";
const OCT2 = "Diagramas Octtane T2/T2S (tabela de sensor de fase)";

export const SENSOR_PINOUTS: readonly SensorPinout[] = [
  // TPS
  {
    id: "tps-vw-gol",
    parts: ["part-tps-gol", "part-tps-corsa"],
    name: "VW Gol (motor AP)",
    source: OCT,
    pins: [
      ["A", "sensorNeg"],
      ["B", "v5"],
      ["C", "signal"],
    ],
  },
  {
    id: "tps-gm-corsa",
    parts: ["part-tps-gol", "part-tps-corsa"],
    name: "GM Corsa",
    source: OCT,
    pins: [
      ["A", "v5"],
      ["B", "sensorNeg"],
      ["C", "signal"],
    ],
  },
  {
    id: "tps-fiat-uno",
    parts: ["part-tps-gol", "part-tps-corsa"],
    name: "Fiat Uno",
    source: OCT,
    pins: [
      ["1", "sensorNeg"],
      ["2", "v5"],
      ["3", "signal"],
    ],
  },
  // rotacao hall
  {
    id: "ckp-hall-vw",
    parts: ["part-crank-hall"],
    name: "VW TotalFlex / Gol (5V)",
    source: OCT,
    pins: [
      ["1", "v5"],
      ["2", "signal"],
      ["3", "sensorNeg"],
    ],
  },
  {
    id: "ckp-hall-gm-12596851",
    parts: ["part-crank-hall"],
    name: "GM 12596851 (12V)",
    source: OCT,
    pins: [
      ["A", "v12"],
      ["B", "sensorNeg"],
      ["C", "signal"],
    ],
  },
  {
    id: "ckp-hall-fiat-18",
    parts: ["part-crank-hall"],
    name: "Fiat 1.8 16V (5V)",
    source: OCT,
    pins: [
      ["1", "sensorNeg"],
      ["2", "signal"],
      ["3", "v5"],
    ],
  },
  {
    id: "ckp-hall-gm-5v",
    parts: ["part-crank-hall"],
    name: "GM (5V)",
    source: OCT,
    pins: [
      ["1", "v5"],
      ["2", "sensorNeg"],
      ["3", "signal"],
    ],
  },
  {
    id: "ckp-hall-bosch",
    parts: ["part-crank-hall"],
    name: "Bosch 3 fios (5V)",
    source: OCT,
    pins: [
      ["1", "sensorNeg"],
      ["2", "signal"],
      ["3", "v5"],
    ],
  },
  // rotacao indutivo
  {
    id: "ckp-vr-siemens",
    parts: ["part-crank-vr"],
    name: "Siemens 2 fios (Renault Clio)",
    source: OCT,
    pins: [
      ["1", "signal"],
      ["2", "signalNeg"],
    ],
  },
  {
    id: "ckp-vr-bosch-omega",
    parts: ["part-crank-vr"],
    name: "Bosch 3 fios (Omega, Marea 5 cil.)",
    source: OCT,
    pins: [
      ["1", "signalNeg"],
      ["2", "signal"],
      ["3", "shield"],
    ],
  },
  {
    id: "ckp-vr-bosch-corsa",
    parts: ["part-crank-vr"],
    name: "Bosch 3 fios (Corsa 8V)",
    source: OCT,
    pins: [
      ["1", "signal"],
      ["2", "signalNeg"],
      ["3", "shield"],
    ],
  },
  {
    id: "ckp-vr-ford-zetec",
    parts: ["part-crank-vr"],
    name: "Ford Zetec 2 fios",
    source: OCT,
    pins: [
      ["1", "signal"],
      ["2", "signalNeg"],
    ],
  },
  {
    id: "ckp-vr-bosch-a3",
    parts: ["part-crank-vr"],
    name: "Bosch 3 fios (Audi A3 1.8T 20V)",
    source: OCT,
    pins: [
      ["1", "shield"],
      ["2", "signalNeg"],
      ["3", "signal"],
    ],
  },
  {
    id: "ckp-vr-fiat",
    parts: ["part-crank-vr"],
    name: "Fiat 3 fios (Palio, Uno)",
    source: OCT,
    pins: [
      ["+", "signal"],
      ["−", "signalNeg"],
      ["S", "shield"],
    ],
  },
  // fase
  {
    id: "cmp-hall-delphi-s10",
    parts: ["part-cam-hall"],
    name: "Delphi GM S10 4.3 V6",
    source: OCT2,
    pins: [
      ["A", "sensorNeg"],
      ["B", "signal"],
      ["C", "v5"],
    ],
  },
  {
    id: "cmp-hall-bosch-vw",
    parts: ["part-cam-hall"],
    name: "Bosch VW/Audi 1.8T 20V, Fiat Marea 5 cil.",
    source: OCT2,
    pins: [
      ["1", "v5"],
      ["2", "signal"],
      ["3", "sensorNeg"],
    ],
  },
];

export const ecuPinout = (id: string | undefined): EcuPinout | undefined =>
  ECU_PINOUTS.find((p) => p.id === id);
export const sensorPinout = (id: string | undefined): SensorPinout | undefined =>
  SENSOR_PINOUTS.find((p) => p.id === id);
export const sensorPinoutsFor = (part: string | undefined): SensorPinout[] =>
  part ? SENSOR_PINOUTS.filter((p) => p.parts.includes(part)) : [];
