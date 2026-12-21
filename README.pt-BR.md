<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg" />
    <img src="docs/images/logo-light.svg" alt="TrackWire" width="440" />
  </picture>
</p>

<p align="center">
  <b>Desenhe chicotes de injeção e de motor do jeito que a oficina precisa.</b><br />
  Planta e esquema, pinagens reais, verificação de coerência e uma lista de fios para crimpar.
</p>

<p align="center">
  <a href="https://github.com/Gontijex/TrackWire/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Gontijex/TrackWire?include_prereleases&amp;label=release&amp;color=fca311&amp;labelColor=14213d" /></a>
  <a href="https://github.com/Gontijex/TrackWire/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Gontijex/TrackWire/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="LICENSE"><img alt="Licença: MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-fca311?labelColor=14213d" /></a>
</p>

<p align="center">
  <a href="https://github.com/Gontijex/TrackWire/releases"><b>Baixar a beta</b></a> ·
  <a href="README.md">English</a>
</p>

> **Beta.** O TrackWire 2.0 está em beta: o formato dos desenhos é estável e todo arquivo abre nas
> versões seguintes, mas a interface ainda está mudando. Guarde o `.json` do que for importante.

É um site estático: sem servidor, sem conta, sem cadastro e nada sai do navegador. O desenho fica no seu
computador e é salvo num arquivo `.json` que é seu. Um único arquivo HTML é o programa inteiro: baixe na
release e abra com dois cliques.

![A planta e o esquema lado a lado, com um chicote de motor quatro cilindros](docs/images/trackwire-overview.png)

## Um chicote de verdade: Golf MK3 VR6

![O chicote do motor do Golf MK3 VR6 desenhado no TrackWire](docs/images/trackwire-golf-vr6.png)

[`docs/examples/golf-mk3-vr6.json`](docs/examples/golf-mk3-vr6.json) é um chicote de motor completo,
desenhado no TrackWire para ser crimpado à mão: um VW Golf MK3 GTI com VR6 2.8 12v aspirado, seis corpos
de borboleta individuais e uma Mega Speed MS3-X, revisão K. São 124 pontos, 123 ramos e 97 quadros: dois
conectores da ECU, dois pares de CPC na parede corta-fogo, caixas de relés e fusíveis, flautas de bobinas e
bicos, sensores com a pinagem real, pressão de óleo e de combustível com FuelTech PS-10B, emendas,
revestimentos e o passa-fio. Abra em **Arquivo › Abrir**.

## O que ele faz

| Recurso                       | Descrição                                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pinagens de ECU**           | Escolha a ECU e o quadro se preenche pelo manual do fabricante: FuelTech FT300, FT450/FT550, FT470, FT600/FT700, Mega Speed MS3-X e MS2-X, Pandoo, Octtane T1 G3, Pro Tune |
| **Sensores reais**            | TPS, rotação e fase com a peça que está no carro (VW, GM, Fiat, Ford, Bosch, Delphi, Denso…) e a ordem dos pinos da ficha técnica                                          |
| **Observações do fabricante** | As notas que vêm com a pinagem (as sete da Mega Speed, por exemplo) aparecem logo embaixo dela                                                                             |
| **Barra de ferramentas**      | Selecionar, Ramo, Conector, Emenda, Etiqueta, Parede, Passa-fio, Zona e Apagar na lateral, a um clique; um conector solto num ramo ganha a própria derivação               |
| **Planta e esquema**          | O mesmo chicote como desenho de bancada e como circuito; o fio escolhido numa vista acende na outra                                                                        |
| **Quadros de pinos**          | Pinagem editada direto na folha; preencha o destino e a outra ponta se preenche sozinha, com cor e bitola                                                                  |
| **Verificação**               | Destinos que não batem, pinos faltando, ligações de mão única e a mesma cor em três ou mais conectores, cada um clicável                                                   |
| **Lista de fios**             | Gerada dos quadros, com comprimentos somados, exportável em CSV, SVG, PNG ou impressa                                                                                      |
| **Arquivo único**             | Um HTML que abre com dois cliques, sem servidor, e funciona offline                                                                                                        |

## Para começar

Para usar: baixe `trackwire-…-standalone.html` na [página de releases](https://github.com/Gontijex/TrackWire/releases)
e abra no navegador.

Para desenvolver, com Node 22.12 ou mais novo:

```bash
git clone https://github.com/Gontijex/TrackWire.git
cd TrackWire
npm install
npm run dev        # http://localhost:5173
```

`npm run build:standalone` gera `dist-standalone/index.html`, o programa inteiro num arquivo só.

## Colaboradores

<table>
  <tr>
    <td align="center"><a href="https://github.com/Gontijex"><img src="https://github.com/Gontijex.png?size=96" width="72" alt="" /><br /><b>Gontijex</b></a><br />TrackWire: mantenedor</td>
    <td align="center"><a href="https://github.com/0xDevDav"><img src="https://github.com/0xDevDav.png?size=96" width="72" alt="" /><br /><b>0xDevDav</b></a><br />Harness Designer: autor original</td>
    <td align="center"><a href="https://github.com/jtdyal"><img src="https://github.com/jtdyal.png?size=96" width="72" alt="" /><br /><b>jtdyal</b></a><br />Harness Designer: colaborador</td>
  </tr>
</table>

O TrackWire é um fork do **[Harness Designer](https://github.com/0xDevDav/harness-designer)**, de 0xDevDav, com contribuições de jtdyal. A
folha, os quadros de pinos, as verificações, a lista de fios e os plugins são trabalho dele; o TrackWire
leva esse trabalho para os chicotes de motor e de injeção. Quer ajudar? Leia o
**[CONTRIBUTING.md](CONTRIBUTING.md)** e abra uma issue ou um pull request.

## Licença

MIT: veja a **[LICENSE](LICENSE)**. O copyright original do Harness Designer continua lá, como a licença pede.
