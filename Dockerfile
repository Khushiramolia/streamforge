# ──────────────────────────────────────────────────────────────────────────────
# Build NGINX from source with the nginx-rtmp-module baked in.
# We use a multi-stage build so the final image stays lean.
# ──────────────────────────────────────────────────────────────────────────────
FROM alpine:3.18 AS builder

ARG NGINX_VERSION=1.25.3
ARG RTMP_MODULE_VERSION=1.2.2

RUN apk add --no-cache \
    build-base \
    openssl-dev \
    pcre-dev \
    zlib-dev \
    wget \
    git

# Download nginx source
RUN wget -q http://nginx.org/download/nginx-${NGINX_VERSION}.tar.gz \
    && tar -zxf nginx-${NGINX_VERSION}.tar.gz

# Download nginx-rtmp-module
RUN wget -q https://github.com/arut/nginx-rtmp-module/archive/v${RTMP_MODULE_VERSION}.tar.gz \
    && tar -zxf v${RTMP_MODULE_VERSION}.tar.gz

# Compile nginx + rtmp module
RUN cd nginx-${NGINX_VERSION} && ./configure \
        --prefix=/etc/nginx \
        --sbin-path=/usr/sbin/nginx \
        --conf-path=/etc/nginx/nginx.conf \
        --error-log-path=/var/log/nginx/error.log \
        --http-log-path=/var/log/nginx/access.log \
        --pid-path=/var/run/nginx.pid \
        --with-http_ssl_module \
        --with-http_v2_module \
        --add-module=../nginx-rtmp-module-${RTMP_MODULE_VERSION} \
    && make -j$(nproc) \
    && make install

# ──────────────────────────────────────────────────────────────────────────────
FROM alpine:3.18

RUN apk add --no-cache \
    ffmpeg \
    pcre \
    openssl \
    zlib \
    curl

COPY --from=builder /usr/sbin/nginx /usr/sbin/nginx
COPY --from=builder /etc/nginx /etc/nginx

# HLS segments live here (shared volume with backend)
RUN mkdir -p /tmp/hls && chmod 777 /tmp/hls

EXPOSE 1935 8080

CMD ["nginx", "-g", "daemon off;"]
