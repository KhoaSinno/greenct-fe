FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
ENV BLENDER_VERSION=4.2.3
ENV BLENDER_URL=https://download.blender.org/release/Blender4.2/blender-${BLENDER_VERSION}-linux-x64.tar.xz

# Install minimal runtime libraries required by Blender Headless
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl xz-utils ca-certificates \
    libx11-6 libxi6 libxrender1 libxxf86vm1 libxfixes3 \
    libgl1 libglu1-mesa libsm6 libxkbcommon0 libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install Blender 4.2 LTS Headless
RUN curl -fsSL "${BLENDER_URL}" -o /tmp/blender.tar.xz \
    && mkdir -p /opt/blender \
    && tar -xf /tmp/blender.tar.xz -C /opt/blender --strip-components=1 \
    && ln -s /opt/blender/blender /usr/local/bin/blender \
    && rm -f /tmp/blender.tar.xz

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY src/lib/storage ./src/lib/storage
COPY worker ./worker
COPY tsconfig.json ./

CMD ["npx", "tsx", "worker/index.ts"]
