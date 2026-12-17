// node finish.mjs <out.mp4> <clip> [clip...]
// A clip is file,start,length,crop with times in seconds and crop as width:height:x:y.
// Crops each screen recording to the page, joins them, adds fades, exports 1080p at 60fps.
import { spawnSync } from 'node:child_process';

const [out, ...specs] = process.argv.slice(2);
if (!out || !specs.length) { console.error('node finish.mjs out.mp4 "file.mov,start,length,w:h:x:y" ...'); process.exit(1); }
const clips = specs.map(s => { const p = s.split(','), [start, length, crop] = p.splice(-3); return { file: p.join(','), start, length: +length, crop }; });
const total = clips.reduce((sum, c) => sum + c.length, 0);
const graph = clips.map((c, i) => `[${i}:v]crop=${c.crop},scale=1920:1080:flags=lanczos,setsar=1,fps=60,format=yuv420p[v${i}];`).join('')
  + clips.map((_, i) => `[v${i}]`).join('')
  + `concat=n=${clips.length}:v=1:a=0,fade=in:st=0:d=0.4,fade=out:st=${(total - 0.8).toFixed(3)}:d=0.8[v]`;
const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-v', 'error', '-y',
  ...clips.flatMap(c => ['-ss', c.start, '-t', String(c.length), '-i', c.file]),
  '-filter_complex', graph, '-map', '[v]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(out, total.toFixed(1) + 's');
