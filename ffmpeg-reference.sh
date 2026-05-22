#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# docs/ffmpeg-reference.sh
#
# Useful FFmpeg commands for testing the streaming platform locally.
# These do NOT require OBS – great for CI testing or demos.
# ──────────────────────────────────────────────────────────────────────────────

# Replace with your actual stream key from POST /api/v1/streams
STREAM_KEY="your_stream_key_here"
RTMP_URL="rtmp://localhost:1935/live/${STREAM_KEY}"

echo "=== StreamForge FFmpeg Reference Commands ==="

# ── 1. Push a test pattern (colour bars) as a live stream ─────────────────────
echo ""
echo "1. Test pattern stream (colour bars + tone):"
cat << 'CMD'
ffmpeg \
  -re \
  -f lavfi -i "testsrc=size=1280x720:rate=30" \
  -f lavfi -i "sine=frequency=440:sample_rate=44100" \
  -c:v libx264 -preset veryfast -tune zerolatency \
  -b:v 2500k -maxrate 2750k -bufsize 5000k \
  -c:a aac -b:a 128k \
  -f flv \
  rtmp://localhost:1935/live/YOUR_STREAM_KEY
CMD

# ── 2. Push a local video file as a looping stream ────────────────────────────
echo ""
echo "2. Loop a local video file:"
cat << 'CMD'
ffmpeg \
  -re -stream_loop -1 \
  -i /path/to/your/video.mp4 \
  -c:v libx264 -preset veryfast -tune zerolatency \
  -b:v 2500k -c:a aac -b:a 128k \
  -f flv \
  rtmp://localhost:1935/live/YOUR_STREAM_KEY
CMD

# ── 3. Manual RTMP→HLS transcode (what NGINX exec_push does automatically) ────
echo ""
echo "3. Manual RTMP → HLS (multi-bitrate):"
cat << 'CMD'
ffmpeg -i rtmp://localhost:1935/live/YOUR_STREAM_KEY \
  -map 0:v -map 0:a -map 0:v -map 0:a -map 0:v -map 0:a \
  \
  -c:v:0 libx264 -b:v:0 2500k -s:v:0 1280x720 -preset veryfast \
  -c:v:1 libx264 -b:v:1 1000k -s:v:1 854x480  -preset veryfast \
  -c:v:2 libx264 -b:v:2 500k  -s:v:2 640x360  -preset veryfast \
  \
  -c:a aac -b:a 128k \
  \
  -f hls \
  -hls_time 2 \
  -hls_list_size 6 \
  -hls_flags delete_segments \
  -master_pl_name index.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2" \
  -hls_segment_filename '/tmp/hls/YOUR_STREAM_KEY/%v_%03d.ts' \
  '/tmp/hls/YOUR_STREAM_KEY/%v.m3u8'
CMD

# ── 4. Pull HLS and record to file ────────────────────────────────────────────
echo ""
echo "4. Record HLS stream to file:"
cat << 'CMD'
ffmpeg \
  -i http://localhost:8080/hls/YOUR_STREAM_KEY/index.m3u8 \
  -c copy \
  recorded_stream.mp4
CMD

# ── 5. Screen capture stream (Linux, requires x11grab) ────────────────────────
echo ""
echo "5. Capture screen and stream:"
cat << 'CMD'
ffmpeg \
  -f x11grab -s 1920x1080 -r 30 -i :0.0 \
  -f pulse -i default \
  -c:v libx264 -preset veryfast -tune zerolatency \
  -b:v 3000k -c:a aac -b:a 128k \
  -f flv \
  rtmp://localhost:1935/live/YOUR_STREAM_KEY
CMD
