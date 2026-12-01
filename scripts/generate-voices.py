#!/usr/bin/env python3
"""Gera as falas gravadas do modo Gravadas.

Lê src/i18n/{pt,es,en}.json, escreve scripts/voices/manifest.json e os MP3
em public/audio/voices/<lang>/<id>.mp3 (64 kbps, mono).

Uso:
  python3 scripts/generate-voices.py            # manifesto + áudio que falta
  python3 scripts/generate-voices.py --manifest # só o manifesto
  python3 scripts/generate-voices.py --force    # refaz os MP3
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
I18N = ROOT / "src" / "i18n"
ARCS = ROOT / "src" / "data" / "arcs.json"
EXTRA = ROOT / "scripts" / "voices" / "extra-lines.json"
ENC = ROOT / "src" / "i18n" / "enc.json"
MANIFEST = ROOT / "scripts" / "voices" / "manifest.json"
OUT = ROOT / "public" / "audio" / "voices"

# Uma voz por personagem, o mesmo jeito (gênero e idade) nos três idiomas.
# pt-BR só tem Antonio (homem) e Francisca/Thalita (mulher). es-VE só tem
# Sebastian e Paola. O tom (ritmo e altura) separa quem divide a mesma voz base.
# Voz, ritmo, altura.
VOICES: dict[str, dict[str, tuple[str, str, str]]] = {
    "narrator": {
        "pt": ("pt-BR-AntonioNeural", "-8%", "-2Hz"),
        "es": ("es-VE-SebastianNeural", "-8%", "-2Hz"),
        "en": ("en-US-GuyNeural", "-6%", "+0Hz"),
    },
    "sander": {
        "pt": ("pt-BR-AntonioNeural", "+8%", "+6Hz"),
        "es": ("es-VE-SebastianNeural", "+8%", "+6Hz"),
        "en": ("en-US-AndrewNeural", "+4%", "+2Hz"),
    },
    "nayara": {
        "pt": ("pt-BR-ThalitaMultilingualNeural", "+6%", "+4Hz"),
        "es": ("es-VE-PaolaNeural", "+6%", "+4Hz"),
        "en": ("en-US-JennyNeural", "+4%", "+2Hz"),
    },
    "ramon": {
        "pt": ("pt-BR-AntonioNeural", "-22%", "-16Hz"),
        "es": ("es-VE-SebastianNeural", "-24%", "-16Hz"),
        "en": ("en-US-ChristopherNeural", "-14%", "-10Hz"),
    },
    "luna": {
        "pt": ("pt-BR-FranciscaNeural", "+12%", "+8Hz"),
        "es": ("es-CO-SalomeNeural", "+8%", "+6Hz"),
        "en": ("en-US-AriaNeural", "+6%", "+4Hz"),
    },
    "montiel": {
        "pt": ("pt-BR-FranciscaNeural", "-6%", "-2Hz"),
        "es": ("es-MX-DaliaNeural", "-4%", "+0Hz"),
        "en": ("en-US-MichelleNeural", "-4%", "+0Hz"),
    },
    "ernesto": {
        "pt": ("pt-BR-AntonioNeural", "-10%", "-6Hz"),
        "es": ("es-MX-JorgeNeural", "-8%", "-4Hz"),
        "en": ("en-US-EricNeural", "-6%", "-4Hz"),
    },
    "caiman": {
        "pt": ("pt-BR-AntonioNeural", "-4%", "-10Hz"),
        "es": ("es-CO-GonzaloNeural", "-4%", "-6Hz"),
        "en": ("en-US-BrianNeural", "-2%", "-6Hz"),
    },
    "krim": {
        "pt": ("pt-BR-AntonioNeural", "+20%", "+18Hz"),
        "es": ("es-VE-SebastianNeural", "+20%", "+18Hz"),
        "en": ("en-US-AndrewNeural", "+16%", "+16Hz"),
    },
    "lucha": {
        "pt": ("pt-BR-FranciscaNeural", "-14%", "-6Hz"),
        "es": ("es-ES-ElviraNeural", "-10%", "-4Hz"),
        "en": ("en-US-EmmaNeural", "-8%", "-2Hz"),
    },
    "miner": {
        "pt": ("pt-BR-AntonioNeural", "+12%", "-12Hz"),
        "es": ("es-CO-GonzaloNeural", "+10%", "-8Hz"),
        "en": ("en-US-SteffanNeural", "+6%", "-6Hz"),
    },
    "cloud": {
        "pt": ("pt-BR-AntonioNeural", "-28%", "-8Hz"),
        "es": ("es-VE-SebastianNeural", "-28%", "-10Hz"),
        "en": ("en-US-ChristopherNeural", "-20%", "-6Hz"),
    },
    "visitor_m": {
        "pt": ("pt-BR-AntonioNeural", "+16%", "+12Hz"),
        "es": ("es-VE-SebastianNeural", "+16%", "+12Hz"),
        "en": ("en-US-GuyNeural", "+12%", "+8Hz"),
    },
    "visitor_f": {
        "pt": ("pt-BR-ThalitaMultilingualNeural", "-4%", "+8Hz"),
        "es": ("es-VE-PaolaNeural", "-2%", "+8Hz"),
        "en": ("en-US-EmmaNeural", "+8%", "+4Hz"),
    },
    "guide_f": {
        "pt": ("pt-BR-FranciscaNeural", "-2%", "-4Hz"),
        "es": ("es-MX-DaliaNeural", "+8%", "+2Hz"),
        "en": ("en-US-MichelleNeural", "+8%", "+2Hz"),
    },
    "worker": {
        "pt": ("pt-BR-AntonioNeural", "-2%", "-4Hz"),
        "es": ("es-MX-JorgeNeural", "+8%", "+2Hz"),
        "en": ("en-US-BrianNeural", "+10%", "+2Hz"),
    },
    "boss": {
        "pt": ("pt-BR-AntonioNeural", "+2%", "-14Hz"),
        "es": ("es-CO-GonzaloNeural", "+6%", "-12Hz"),
        "en": ("en-US-SteffanNeural", "-6%", "-10Hz"),
    },
    "irregular": {
        "pt": ("pt-BR-AntonioNeural", "-16%", "-8Hz"),
        "es": ("es-VE-SebastianNeural", "-12%", "-8Hz"),
        "en": ("en-US-ChristopherNeural", "+4%", "-4Hz"),
    },
    "local": {
        "pt": ("pt-BR-FranciscaNeural", "+2%", "+0Hz"),
        "es": ("es-ES-ElviraNeural", "+6%", "+2Hz"),
        "en": ("en-US-AriaNeural", "-6%", "+0Hz"),
    },
}

ENC_VOICE = {
    "lost": "visitor_m",
    "photo": "visitor_f",
    "pack": "visitor_m",
    "tour": "guide_f",
    "litter": "visitor_m",
    "worker": "worker",
    "boss": "boss",
    "check": "irregular",
    "extort": "irregular",
    "recruit": "irregular",
    "weather": "local",
    "money": "local",
    "family": "local",
    "football": "local",
    "food": "local",
    "rumor": "local",
    "tourism": "local",
    "pemon": "local",
}

# Kai e os meninos não falam: a narração descreve. Mesma voz do narrador.
VOICE_FOR = {
    "kai": "narrator",
    "meninos": "narrator",
    "intro": "narrator",
    "clue": "narrator",
    "end": "narrator",
    "lm": "narrator",
}

DLG_CAST = {
    "nayara_intro": ["nayara", "sander", "nayara", "nayara", "nayara"],
    "abuelo": ["ramon", "ramon", "ramon", "ramon"],
    "enigma_ok": ["sander", "ramon", "sander", "ramon"],
    "curiara_sale": ["sander", "montiel", "montiel"],
    "canon": ["montiel", "sander"],
    "mirador_llega": ["sander", "sander"],
    "pista_enigma": ["ramon"],
    "nayara_confia": ["nayara"],
    "nayara_recela": ["nayara"],
    "montiel_aliada": ["montiel"],
    "montiel_duda": ["montiel"],
    "abuelo_permiso": ["ramon"],
    "abuelo_sinpermiso": ["ramon"],
    "post_enigma": ["sander", "ramon"],
    "final_mineros": ["miner", "sander"],
    "final_criatura": ["sander", "cloud"],
    "final_voz": ["ernesto", "ernesto"],
    "cristal_tomado": ["sander"],
    "cristal_respetado": ["sander"],
    "luz_cima": ["sander", "sander"],
    "wazaca_llega": ["sander"],
    "primer_hallazgo": ["sander"],
}


def speakable(html: str) -> str:
    text = re.sub(r"<i>.*?</i>", " ", html, flags=re.I | re.S)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def merge_extra() -> None:
    extra = json.loads(EXTRA.read_text(encoding="utf-8"))
    for lang, block in extra.items():
        path = I18N / f"{lang}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        for section, values in block.items():
            bucket = data.setdefault(section, {})
            bucket.update(values)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def secret_say_steps() -> set[tuple[str, int]]:
    arcs = json.loads(ARCS.read_text(encoding="utf-8"))
    found: set[tuple[str, int]] = set()
    for cast in arcs["cast"]:
        for i, step in enumerate(cast["steps"]):
            if step.get("kind") == "talk" and step.get("secret"):
                found.add((cast["id"], i))
    return found


def file_id(key: str) -> str | None:
    if key in ("needRiver",):
        return "narrator.needRiver"
    if key == "ramon.blocked":
        return "ramon.blocked"
    m = re.match(r"^([a-z]+)\.say\.(\d+)$", key)
    if m:
        return f"{m.group(1)}.s{m.group(2)}"
    m = re.match(r"^([a-z]+)\.prompt\.(\d+)$", key)
    if m:
        return f"{m.group(1)}.c{m.group(2)}"
    m = re.match(r"^([a-z]+)\.lines\.([a-z]+)$", key)
    if m:
        return f"{m.group(1)}.m.{m.group(2)}"
    m = re.match(r"^([a-z]+)\.refuse\.([a-z]+)$", key)
    if m:
        return f"{m.group(1)}.r.{m.group(2)}"
    return None


def character_of(key: str, fid: str) -> str:
    if fid.startswith("narrator"):
        return "narrator"
    if key.startswith("ramon.") or fid.startswith("ramon."):
        return "ramon"
    name = fid.split(".")[0]
    return VOICE_FOR.get(name, name)


def build_rows() -> list[dict]:
    rows: list[dict] = []
    locales = {lang: json.loads((I18N / f"{lang}.json").read_text(encoding="utf-8")) for lang in ("pt", "es", "en")}
    secrets = secret_say_steps()
    seen: set[tuple[str, str]] = set()

    def add(lang: str, fid: str, character: str, text: str) -> None:
        text = speakable(text)
        if not text:
            return
        key = (lang, fid)
        if key in seen:
            return
        seen.add(key)
        voice, rate, pitch = VOICES[VOICE_FOR.get(character, character)][lang]
        rows.append({
            "id": fid,
            "character": character,
            "lang": lang,
            "text": text,
            "voice": voice,
            "rate": rate,
            "pitch": pitch,
        })

    for lang, data in locales.items():
        for i, html in enumerate(data["intro"]):
            add(lang, f"intro.{i}", "narrator", html)
        for place, pack in data["lm"].items():
            add(lang, f"lm.{place}", "narrator", pack["toast"])
        for key, text in data.get("end", {}).items():
            add(lang, f"end.{key}", "narrator", text)
        for key, text in data.get("dlg", {}).items():
            scene, idx_s = key.rsplit(".", 1)
            cast = DLG_CAST.get(scene)
            if not cast:
                continue
            add(lang, f"dlg.{key}", cast[int(idx_s)], text)
        arc = data["arc"]
        for key, text in arc.items():
            if key.startswith("clue."):
                add(lang, key, "narrator", text)
                continue
            fid = file_id(key)
            if not fid:
                continue
            spoken = text
            say = re.match(r"^([a-z]+)\.say\.(\d+)$", key)
            if say and (say.group(1), int(say.group(2))) in secrets:
                spoken = f"{text} {arc.get(say.group(1) + '.secret', '')}".strip()
            add(lang, fid, character_of(key, fid), spoken)
    enc_all = json.loads(ENC.read_text(encoding="utf-8"))
    for lang, bag in enc_all.items():
        if lang not in ("pt", "es", "en"):
            continue
        for eid, pack in bag.items():
            voice = ENC_VOICE.get(eid, "local")
            add(lang, f"enc.{eid}.open", voice, pack["open"])
            for choice in ("a", "b", "c"):
                line = pack.get(choice, {})
                if isinstance(line, dict) and line.get("line"):
                    add(lang, f"enc.{eid}.{choice}", voice, line["line"])
    rows.sort(key=lambda r: (r["lang"], r["id"]))
    return rows


async def synth_one(row: dict, force: bool, sem: asyncio.Semaphore) -> str:
    dest = OUT / row["lang"] / f"{row['id']}.mp3"
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 400 and not force:
        return "skip"
    import edge_tts
    last = "erro"
    async with sem:
        for attempt in range(4):
            raw = dest.with_suffix(".raw.mp3")
            try:
                comm = edge_tts.Communicate(row["text"], row["voice"], rate=row["rate"], pitch=row["pitch"])
                await comm.save(str(raw))
                subprocess.run(
                    ["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-ac", "1", "-ar", "22050",
                     "-codec:a", "libmp3lame", "-b:a", "64k", str(dest)],
                    check=True,
                )
                raw.unlink(missing_ok=True)
                return "ok"
            except Exception as exc:  # noqa: BLE001
                last = str(exc)
                raw.unlink(missing_ok=True)
                await asyncio.sleep(1.5 * (attempt + 1))
    print("FALHOU", row["lang"], row["id"], last, file=sys.stderr)
    return "fail"


async def synth_all(rows: list[dict], force: bool) -> None:
    sem = asyncio.Semaphore(4)
    done = 0
    results = await asyncio.gather(*(synth_one(r, force, sem) for r in rows))
    ok = results.count("ok")
    skip = results.count("skip")
    fail = results.count("fail")
    print(f"novos {ok}  já prontos {skip}  falhas {fail}  total {len(rows)}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", action="store_true", help="só escreve o manifesto")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg não está no PATH")
    merge_extra()
    rows = build_rows()
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"manifesto {len(rows)} falas -> {MANIFEST}")
    if args.manifest:
        return
    asyncio.run(synth_all(rows, args.force))


if __name__ == "__main__":
    main()
