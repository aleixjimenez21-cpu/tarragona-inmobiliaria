import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setCodec('h264');

// Muchas capas con sombras/efectos: con varias pestañas en paralelo Chrome se queda sin
// memoria de GPU y algunos frames salen "en mosaico". 1 pestaña = render más lento pero limpio.
// Si en tu ordenador va bien, puedes subirlo con --concurrency=2 (o más) y revisar el vídeo.
Config.setConcurrency(1);
