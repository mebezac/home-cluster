// bench <models dir> <s16le 16 kHz mono file> <threads> <beam> <seconds>
use std::time::Instant;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (threads, beam, seconds): (usize, usize, usize) =
        (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let mut raw = std::fs::read(&a[2]).unwrap();
    raw.truncate(seconds * 16_000 * 2);
    let pcm: Vec<f32> = raw
        .chunks_exact(2)
        .map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.0)
        .collect();
    let audio = pcm.len() as f64 / 16_000.0;

    let mut models = tinyasr::Models::load_file(
        format!("{}/en-ru-uk.tzf", a[1]),
        format!("{}/silero_vad.onnx", a[1]),
    )
    .unwrap();
    models.set_threads(threads);

    let start = Instant::now();
    let mut words = 0;
    let mut file = tinyasr::Transcription::new(&models, "en", beam).unwrap();
    for chunk in pcm.chunks(16_000) {
        file.push(chunk);
        while let Some(w) = file.next() {
            words += w.len();
        }
    }
    file.finish();
    while let Some(w) = file.next() {
        words += w.len();
    }
    let run = start.elapsed().as_secs_f64();

    let status = std::fs::read_to_string("/proc/self/status").unwrap();
    let peak = status.lines().find(|l| l.starts_with("VmHWM")).unwrap();
    let peak: f64 = peak.split_whitespace().nth(1).unwrap().parse().unwrap();
    println!(
        "RESULT threads={threads} beam={beam} audio={audio:.0}s run={run:.1}s speed={:.1}x peak_rss={:.0}MiB words={words}",
        audio / run,
        peak / 1024.0
    );
}
