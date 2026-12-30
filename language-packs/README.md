# TinyASR language packs

This directory mirrors the 37 optional `.tzf.gz` models from [TinyASR at c2e03f2](https://github.com/dkaraush/tinyasr/tree/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/models). They are unmodified gzip-compressed data. The English, Russian and Ukrainian model lives in [public/tinyasr](../public/tinyasr/). The browser extension includes only that model, the Silero VAD network and the local runtime.

The files are served individually from a pinned GitHub commit. Keep that commit reachable when publishing updates. Git archives exclude this directory. A full clone still includes the model files.

TinyASR by dkaraush (TelegramMessenger) is distributed under the [Apache License 2.0](../public/tinyasr/LICENSE-Apache-2.0.txt). See the [notices](../public/tinyasr/NOTICES.txt) and [model card](https://huggingface.co/TelegramMessenger/TinyASR) for attribution. Training data includes [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) by ESPnet ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)).
