# Job image for the tofu-runner Forgejo Actions labels (kubernetes/apps/tofu/tofu-runner).
# tofu plus the tools the gate script needs: sh/bash, git, jq, curl. No node, so
# workflows use plain `run:` steps, not `uses:` actions.
#
# Since OpenTofu 1.10 the official image is a binary donor only: copy tofu out
# of the -minimal image. Keep this tofu version equal to the mise pin in
# laboratory-casa/silo-tofu.
FROM ghcr.io/opentofu/opentofu:1.13.14-minimal@sha256:4a7279de70791ed245ae136f5434632a18b34443549557d806fde49124806368 AS tofu

# changelog: compare vOLD...vNEW at github.com/alpinelinux/aports/compare for Alpine package changes
FROM docker.io/library/alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
RUN apk add --no-cache bash ca-certificates curl git jq
COPY --from=tofu /usr/local/bin/tofu /usr/local/bin/tofu
# The job pod runs as 3000 with a read-only root filesystem. HOME is on the
# /tmp emptyDir of the podspec; the runner mounts the job workdir itself.
ENV HOME=/tmp/home \
    TF_IN_AUTOMATION=1 \
    CHECKPOINT_DISABLE=1
USER 3000:3000
