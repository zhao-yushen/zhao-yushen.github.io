/** Resolves once the page has been painted, so starting WebGL never delays the first view. */
export const afterPaint = () => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

/** Compiles off the main path where the browser allows it. Asking for the status early would block every other paint. */
export async function buildProgram(gl: WebGLRenderingContext, vert: string, frag: string) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const prog = gl.createProgram()!;
  const shaders = [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].map(([type, src]) => {
    const s = gl.createShader(type as number)!;
    gl.shaderSource(s, src as string);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    return s;
  });
  gl.bindAttribLocation(prog, 0, 'p'); // the same full-screen triangle serves every program
  gl.linkProgram(prog);
  if (parallel) while (!gl.isContextLost() && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    shaders.forEach((s) => gl.getShaderInfoLog(s) && console.warn(gl.getShaderInfoLog(s)));
    throw new Error('shader link failed');
  }
  return prog;
}

/** Decodes away from the main thread; falls back to a normal image where that is not supported. */
export async function loadBitmap(src: string): Promise<TexImageSource> {
  try {
    // if the page is already fetching this picture for an <img>, let it finish: the second request then comes from the cache
    const same = [...document.images].find((im) => im.getAttribute('src') === src && !im.complete);
    if (same) await new Promise((ok) => ['load', 'error'].forEach((type) => same.addEventListener(type, ok, { once: true })));
    const res = await fetch(src);
    if (!res.ok) throw new Error(String(res.status));
    return await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  } catch {
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  }
}

export const releaseBitmap = (im: TexImageSource) => { if ('close' in im) (im as ImageBitmap).close(); };
