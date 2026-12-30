package de.squizyy.client;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.IntBuffer;
import java.nio.ShortBuffer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;
import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import javax.sound.sampled.SourceDataLine;
import net.fabricmc.loader.api.FabricLoader;
import org.lwjgl.stb.STBVorbis;
import org.lwjgl.system.MemoryStack;
import org.lwjgl.system.MemoryUtil;
import org.lwjgl.system.libc.LibCStdlib;

/** Spielt .ogg- und .wav-Dateien aus config/squizyyclient/music. */
final class Music {
    static final Path FOLDER = FabricLoader.getInstance().getConfigDir().resolve("squizyyclient/music");
    private static volatile int generation;
    private static volatile boolean paused;
    private static volatile String current;
    static volatile String error;

    static List<Path> tracks() {
        try {
            Files.createDirectories(FOLDER);
            try (Stream<Path> files = Files.list(FOLDER)) {
                return files.filter(p -> {
                    String name = p.getFileName().toString().toLowerCase(Locale.ROOT);
                    return name.endsWith(".ogg") || name.endsWith(".wav");
                }).sorted().toList();
            }
        } catch (IOException e) { return List.of(); }
    }

    static String current() { return current; }
    static boolean paused() { return paused; }
    static void pause() { paused = !paused; }

    static void stop() {
        generation++;
        current = null;
        paused = false;
    }

    static String title(Path file) {
        String name = file.getFileName().toString();
        return name.substring(0, name.lastIndexOf('.'));
    }

    static void play(Path file) {
        int mine = ++generation;
        paused = false;
        error = null;
        current = title(file);
        Thread thread = new Thread(() -> run(file, mine), "SquizyyClient Musik");
        thread.setDaemon(true);
        thread.start();
    }

    static void next() {
        List<Path> tracks = tracks();
        if (tracks.isEmpty()) { stop(); return; }
        int i = 0;
        for (int k = 0; k < tracks.size(); k++)
            if (title(tracks.get(k)).equals(current)) i = k + 1;
        play(tracks.get(i % tracks.size()));
    }

    private record Sound(byte[] data, AudioFormat format) {}

    private static Sound decode(Path file) throws Exception {
        if (file.toString().toLowerCase(Locale.ROOT).endsWith(".wav")) {
            try (AudioInputStream in = AudioSystem.getAudioInputStream(new File(file.toString()))) {
                AudioFormat source = in.getFormat();
                AudioFormat target = new AudioFormat(source.getSampleRate(), 16, source.getChannels(), true, false);
                try (AudioInputStream pcm = AudioSystem.getAudioInputStream(target, in)) { return new Sound(pcm.readAllBytes(), target); }
            }
        }
        byte[] bytes = Files.readAllBytes(file);
        ByteBuffer input = MemoryUtil.memAlloc(bytes.length);
        try (MemoryStack stack = MemoryStack.stackPush()) {
            input.put(bytes).flip();
            IntBuffer channels = stack.mallocInt(1), rate = stack.mallocInt(1);
            ShortBuffer pcm = STBVorbis.stb_vorbis_decode_memory(input, channels, rate);
            if (pcm == null) throw new IOException("keine gültige OGG-Vorbis-Datei");
            byte[] data = new byte[pcm.remaining() * 2];
            for (int i = 0; i < pcm.remaining(); i++) {
                short sample = pcm.get(pcm.position() + i);
                data[i * 2] = (byte) sample;
                data[i * 2 + 1] = (byte) (sample >> 8);
            }
            LibCStdlib.nfree(MemoryUtil.memAddress(pcm));
            return new Sound(data, new AudioFormat(rate.get(0), 16, channels.get(0), true, false));
        } finally {
            MemoryUtil.memFree(input);
        }
    }

    private static void run(Path file, int mine) {
        try {
            Sound sound = decode(file);
            try (SourceDataLine line = AudioSystem.getSourceDataLine(sound.format())) {
                line.open(sound.format());
                line.start();
                byte[] chunk = new byte[sound.format().getFrameSize() * 2048];
                int offset = 0;
                while (mine == generation && offset < sound.data().length) {
                    if (paused) { Thread.sleep(50); continue; }
                    int length = Math.min(chunk.length, sound.data().length - offset);
                    float volume = Config.INSTANCE.volume / 100f;
                    for (int i = 0; i + 1 < length; i += 2) {
                        int sample = (short) ((sound.data()[offset + i] & 0xFF) | sound.data()[offset + i + 1] << 8);
                        sample = Math.round(sample * volume);
                        chunk[i] = (byte) sample;
                        chunk[i + 1] = (byte) (sample >> 8);
                    }
                    line.write(chunk, 0, length);
                    offset += length;
                }
                if (mine == generation) line.drain();
            }
            if (mine == generation) next();
        } catch (Exception e) {
            if (mine == generation) {
                error = "Kann " + title(file) + " nicht abspielen: " + e.getMessage();
                current = null;
            }
        }
    }
}
