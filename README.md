<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg" />
    <img src="docs/images/logo-light.svg" alt="TrackWire" width="440" />
  </picture>
</p>

<p align="center">
  <b>Draw ECU and engine wiring harnesses the way the workshop expects them.</b><br />
  Formboard and schematic, real pinouts, consistency check and a wire list you can crimp from.
</p>

<p align="center">
  <a href="https://github.com/Gontijex/TrackWire/releases"><img alt="Release" src="https://img.shields.io/github/v/release/Gontijex/TrackWire?include_prereleases&amp;label=release&amp;color=fca311&amp;labelColor=14213d" /></a>
  <a href="https://github.com/Gontijex/TrackWire/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Gontijex/TrackWire/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-fca311?labelColor=14213d" /></a>
</p>

<p align="center">
  <a href="https://github.com/Gontijex/TrackWire/releases"><b>Download the beta</b></a> ·
  <a href="README.pt-BR.md">Português</a>
</p>

> **Beta.** TrackWire 2.0 is in beta: the drawing format is stable and every file opens
> in later versions, but the interface is still moving. Keep the `.json` of anything that matters.

A static site: no backend, no account, no sign-up, nothing leaving the browser. Your drawing lives on your
own computer and is archived as a `.json` file you own. One HTML file is the whole program: download it from
the release and open it with a double click.

![The sheet and the schematic side by side, showing a four-cylinder engine harness](docs/images/trackwire-overview.png)

_The sample drawing that ships with it, in both views: the sheet on the left, the schematic on the right.
It is the engine harness of a 1.4 petrol four-cylinder: battery and main fuse, fuse box, alternator, an ECU
on two connectors, four injectors and four coils, the sensors, two mated pairs and the run through the
bulkhead to the cluster. A wire picked in one view lights up in the other._

## A real harness: Golf MK3 VR6

![The Golf MK3 VR6 engine harness drawn in TrackWire](docs/images/trackwire-golf-vr6.png)

[`docs/examples/golf-mk3-vr6.json`](docs/examples/golf-mk3-vr6.json) is a complete engine harness drawn
with TrackWire, built to be crimped by hand: a VW Golf MK3 GTI with an aspirated VR6 2.8 12v, six individual
throttle bodies and a Mega Speed MS3-X, revision K. 124 points, 123 branches and 97 tables: two ECU
connectors, two CPC bulkhead pairs, relay and fuse boxes, coil and injector rails, sensors with their real
pin orders, oil and fuel pressure on FuelTech PS-10B, splices, coverings and the firewall with its grommet.
Open it with **File › Open**.

## What's new in TrackWire

| Feature                 | Description                                                                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ECU pinouts**         | Pick the ECU and its table fills from the maker's manual: FuelTech FT300, FT450/FT550, FT470, FT600/FT700, Mega Speed MS3-X and MS2-X, Pandoo, Octtane T1 G3, Pro Tune |
| **Real sensor pins**    | TPS, crank and cam sensors set to the part actually fitted (VW, GM, Fiat, Ford, Bosch, Delphi, Denso…), with the pin order from its datasheet                          |
| **Maker's notes**       | The notes printed with a pinout (Mega Speed's seven, for one) shown right under it, where they are read                                                                |
| **Tool rail**           | Select, Branch, Connector, Splice, Label, Wall, Grommet, Zone and Erase down the left edge, one click each; a connector dropped on a branch grows on its own breakout  |
| **Grouped right-click** | The menu names what was clicked, keeps the common actions on top and the rest one level down                                                                           |
| **Engine bay parts**    | Firewall and grommets, ground symbols, battery clamps, boots, shielded cable, FuelTech PS-10B and more                                                                 |
| **New look**            | Navy and amber, in light and dark                                                                                                                                      |

## What it does

| Feature                     | Description                                                                                                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Formboard drawing**       | Double-line bundles, junction boots, termination symbols, inline labels for fuses, conduit and tape                                                                                                                       |
| **Square or free layout**   | Branches held horizontal and vertical with the corner forming itself, or drawn freehand, with bend points wherever the harness turns                                                                                      |
| **Wires inside the bundle** | Select a branch or a connector and the wires running through it are drawn from the cavity tables, each on its own lane, in its own colour                                                                                 |
| **Wire colours**            | Multi-colour wires marked the way they really are: the first colour is the ground, the rest are bands across it, leaning as if wound round it                                                                             |
| **Schematic view**          | The same harness read as circuits: one box per connector, one line per connection. On its own, or beside the sheet, where what you pick in one view lights up in the other                                                |
| **Cavity tables**           | Pin-outs edited straight on the sheet, tied to their connector                                                                                                                                                            |
| **Housings, terminations**  | Housing and termination tables; a cavity table picks its housing, each cavity its contact, and the counts keep themselves                                                                                                 |
| **Automatic linking**       | Fill in a destination and the matching cavity at the far end fills itself, colour and section included                                                                                                                    |
| **Joints**                  | Two connectors mated: the wire ends there and another begins, so the colour may change and the checks allow it                                                                                                            |
| **Consistency check**       | Mismatched cross-references, missing cavities, one-way links and disagreeing wire properties, each clickable                                                                                                              |
| **Two-ends rule**           | The same colour across three or more connectors is flagged as the wiring mistake it is. Exempt: the wires of a colour that meet at one splice, black as ground, and the colours the drawing leaves out in the Check panel |
| **Wire list**               | Generated from the tables, mirrored pairs collapsed, cut lengths summed, exportable as CSV                                                                                                                                |
| **Bilingual**               | Portuguese and English, switchable at runtime, colour names included                                                                                                                                                      |
| **Plugins**                 | Commands, validation rules, exporters, connector symbols and colour names, without recompiling                                                                                                                            |
| **Command palette**         | `Ctrl+K` for every action and its shortcut                                                                                                                                                                                |
| **Light and dark**          | The sheet stays light in both, because that is what gets printed                                                                                                                                                          |
| **Touch ready**             | Pinch, drag and an offcanvas menu on tablets and phones                                                                                                                                                                   |
| **Single file**             | One HTML file that opens on a double click, with no server at all                                                                                                                                                         |

## Quick start

Node 22.12 or newer, and only to build: what comes out is static.

```bash
git clone https://github.com/Gontijex/TrackWire.git
cd TrackWire
npm install
npm run dev        # http://localhost:5173
```

| Command                    | What it does                                    |
| -------------------------- | ----------------------------------------------- |
| `npm run dev`              | Development server with hot reload              |
| `npm run build`            | Type check, then the static site in `dist/`     |
| `npm run build:standalone` | One self-contained `dist-standalone/index.html` |
| `npm test`                 | Vitest over the core                            |
| `npm run typecheck`        | `tsc --noEmit`                                  |
| `npm run lint`             | ESLint                                          |

There are no runtime dependencies: the program ships as plain files and installs over FTP.

## How it works

**Select and move is always on.** Click to select, drag to move nodes, tables and labels; drag empty space
to pan, wheel to zoom. The same gestures work with fingers.

| Action              | How                                                           |
| ------------------- | ------------------------------------------------------------- |
| Draw a branch       | Right-click empty space → _Start a branch here_, or press `B` |
| Edit anything       | Double-click it on the sheet                                  |
| Add an inline label | Right-click a branch → _Add inline label here_                |
| Fill a pin-out      | Double-click a cell, `Tab` to the next one                    |
| Pick a wire colour  | Double-click the colour cell: IEC 60757 and DIN 47002 palette |
| Copy and paste      | `Ctrl+C`, then `Ctrl+V` puts an identical one at the pointer  |
| Choose several      | `Ctrl+click`, then right-click for what applies to the group  |
| Undo                | `Ctrl+Z`, and every change is one step                        |

There is **no sidebar**: properties are edited where they are drawn, and everything else lives in the
right-click menu.

### The destination of a wire

Written either way, both understood:

```
To = "C3.3"                a single column
To = "C3"  +  PIN = "3"    split across two
```

Fill one end in and the other fills itself. If the target cavity already points somewhere else the
conflict is reported and nothing is overwritten: silently losing a link is worse than not creating one.

## Plugins

A plugin is an ES module exporting an object with `activate(api)`. No build step: write it, install it, it
runs.

```js
export default {
  id: "acme.example",
  name: "Example",
  version: "1.0.0",
  activate(api) {
    api.i18n.add("en", { "plugin.acme.example.hello": "Say hello" });
    api.commands.register({
      id: "acme.example.hello",
      titleKey: "plugin.acme.example.hello",
      run: () => api.ui.toast("Hello!"),
    });
  },
};
```

Two examples ship under `public/plugins/`: branch length totals grouped by covering, and a round DIN
connector symbol with the DIN 47002 colour codes.

> **Note.** Plugins run with the same permissions as the page. External ones are only imported over
> `https:`. See [SECURITY.md](SECURITY.md).

Full API: **[docs/PLUGINS.md](docs/PLUGINS.md)**

Plugins written for Harness Designer run in TrackWire unchanged: community plugins and a template to start
from are at **[harness-designer-plugins](https://github.com/0xDevDav/harness-designer-plugins)**.

## Deploy

Upload the contents of `dist/` to any web host. `base: "./"` means it works from the domain root or from a
subfolder, with no configuration.

For the single-file build, `dist-standalone/index.html` is the whole program: hand it over on a USB stick
and it opens with a double click.

Step by step: **[docs/DEPLOY.md](docs/DEPLOY.md)**

## Project structure

```
TrackWire/
├── src/
│   ├── main.ts           # startup: services, context, listeners
│   ├── app/context.ts    # the service contracts, read this first
│   ├── core/             # pure logic, no DOM: this is what the tests cover
│   ├── render/           # SVG drawing
│   ├── ui/               # interface: bar, menus, panels, in-place editing
│   ├── io/               # storage, files, exporters
│   ├── plugins/          # public API and host
│   └── i18n/             # dictionaries
├── public/plugins/       # example plugins, loaded at runtime
├── tests/                # Vitest over the core
└── docs/                 # architecture, deploy, plugin API, examples
```

Design notes and the reasoning behind the decisions: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

## Contributors

<table>
  <tr>
    <td align="center"><a href="https://github.com/Gontijex"><img src="https://github.com/Gontijex.png?size=96" width="72" alt="" /><br /><b>Gontijex</b></a><br />TrackWire: maintainer</td>
    <td align="center"><a href="https://github.com/0xDevDav"><img src="https://github.com/0xDevDav.png?size=96" width="72" alt="" /><br /><b>0xDevDav</b></a><br />Harness Designer: original author</td>
    <td align="center"><a href="https://github.com/jtdyal"><img src="https://github.com/jtdyal.png?size=96" width="72" alt="" /><br /><b>jtdyal</b></a><br />Harness Designer: contributor</td>
  </tr>
</table>

TrackWire is a fork of **[Harness Designer](https://github.com/0xDevDav/harness-designer)** by 0xDevDav, with contributions from jtdyal, and
everything it is built on (the sheet, the cavity tables, the checks, the wire list, the plugin system) is their
work. TrackWire carries it towards ECU and engine harnesses. Want to help? Read
**[CONTRIBUTING.md](CONTRIBUTING.md)** and open an issue or a pull request.

## Licence

MIT: see **[LICENSE](LICENSE)**. The original copyright of Harness Designer is kept there, as the licence asks.

## Credits

Interface icons from [Bootstrap Icons](https://icons.getbootstrap.com/) (MIT). The paths are embedded in
the code: nothing is fetched from the network, so it works offline and as a single file.
