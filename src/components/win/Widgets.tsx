"use client";
/* eslint-disable @next/next/no-img-element */
import { TRACKS, clockOf, skip, toggle, useMusic } from "@/lib/music";
import { projects } from "./data";

export type Weather = { temp: number; code: number; day: boolean; hours: { at: string; temp: number }[] };
export const weatherText = (c: number) => (c === 0 ? "Clear" : c <= 2 ? "Partly cloudy" : c === 3 ? "Cloudy" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle" : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : "Thunderstorm");

export function WeatherIcon({ w, size }: { w: Weather | null; size: number }) {
  const c = w?.code ?? 3, clear = c === 0, sun = c <= 2, wet = c >= 51;
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true">
      {sun && ((w?.day ?? true) ? <circle cx={clear ? 23 : 18} cy={clear ? 23 : 17} r={clear ? 13 : 10} fill="#ffb91f" /> : <path d={clear ? "M27 8a16 16 0 1 0 12 24A14 14 0 0 1 27 8z" : "M20 6a11 11 0 1 0 9 16A10 10 0 0 1 20 6z"} fill="#ffe08a" />)}
      {!clear && <><path d="M15 38a8 8 0 0 1 .6-16 11 11 0 0 1 20.500 2.200A7 7 0 0 1 36 38z" fill={wet ? "#dfe8f5" : "#fff"} stroke="#b9cbe4" transform={wet ? "translate(0 -7)" : undefined} /></>}
      {wet && <path d="M16 35l-2 6M24 35l-2 6M32 35l-2 6" stroke="#2f8cf0" strokeWidth="2.600" strokeLinecap="round" />}
    </svg>
  );
}

const PLAY = "M3 1l10 6-10 6z", PAUSE = "M2 1h3.500v12H2zM8.500 1H12v12H8.500z", NEXT = "M1 1l8 6-8 6zM10 1h2.500v12H10z", PREV = "M13 1L5 7l8 6zM4 1H1.500v12H4z";
function IconBtn({ d, label, on }: { d: string; label: string; on: () => void }) {
  return <button type="button" className="h ib sm" aria-label={label} title={label} onClick={on}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d={d} fill="currentColor" /></svg></button>;
}

export function MusicWidget({ wall, openCredits }: { wall: string; openCredits: () => void }) {
  const m = useMusic(), t = TRACKS[m.i];
  return (
    <div className="wid wide">
      <div className="mus">
        <div className="art"><img src={wall} alt="" /></div>
        <div className="grow"><small className="t2">{m.error ? "Couldn't play this track" : m.playing ? "I'm listening to" : "Music"}</small><b className="cut">{t.title}</b><small className="t2">{t.artist}</small></div>
        {m.playing && <span className="eq" aria-hidden="true"><i /><i /><i /></span>}
      </div>
      <div className="line"><div style={{ width: m.dur ? `${(m.at / m.dur) * 100}%` : 0 }} /></div>
      <div className="mus-b">
        <small className="t2">{m.dur ? `${clockOf(m.at)} / ${clockOf(m.dur)}` : ""}</small>
        <IconBtn d={PREV} label="Previous track" on={() => skip(-1)} />
        <IconBtn d={m.playing ? PAUSE : PLAY} label={m.playing ? "Pause" : "Play music"} on={toggle} />
        <IconBtn d={NEXT} label="Next track" on={() => skip(1)} />
        <button type="button" className="h sm-l" onClick={openCredits}>All tracks</button>
      </div>
    </div>
  );
}

export default function Widgets(p: { time: string; date: string; wall: string; phone: boolean; roomy: boolean; tall: boolean; weather: Weather | null; failed: boolean; onClock: () => void; onRefile: () => void; onCredits: () => void }) {
  const f = projects[0], w = p.weather;
  return (
    <div className={`widgets ${p.phone ? "ph" : ""}`} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="wid" onClick={p.onClock}><span className="disp clk">{p.time}</span><span className="t2">{p.date}</span></button>
      <div className="wid">
        <div className="w-top t2"><span>Bengaluru</span><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></div>
        {w ? (
          <>
            <div className="w-now"><WeatherIcon w={w} size={46} /><span className="disp">{w.temp}°</span>{!p.phone && <span className="t2">{weatherText(w.code)}</span>}</div>
            {p.roomy && <div className="w-hours">{w.hours.map((h) => <div key={h.at}><span className="t2">{h.at}</span><b>{h.temp}°</b></div>)}</div>}
          </>
        ) : <p className="w-none t2">{p.failed ? "Weather unavailable" : "Loading weather"}</p>}
      </div>
      <MusicWidget wall={p.wall} openCredits={p.onCredits} />
      {p.tall && <button type="button" className="wid feat" onClick={p.onRefile}><img src={f.slides[0].src} alt="" /><span><small className="t2">Featured project</small><b>{f.title}</b><small className="t2">AI resume workspace</small></span></button>}
    </div>
  );
}
