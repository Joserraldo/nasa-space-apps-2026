/** Baked picture of a place, plus what depends on the camera: air, fine grain, attention and the illustrated finish. */
import { DoubleSide, MeshBasicMaterial, type IUniform, type Texture } from "three";
import { DECLARA, PINTA } from "./ilustracion";

export function crearSuperficie(guardar: <T extends { dispose(): void }>(x: T) => T, luz: Record<string, IUniform>) {
  return (map: Texture, bruma: boolean): MeshBasicMaterial => {
    const m = guardar(new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide }));
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, luz);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMundo;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMundo;\nuniform float uFoco;\nuniform float uRadio;\nuniform sampler2D uGrano;\nuniform vec3 uPunto;" + DECLARA)
        .replace("#include <color_fragment>", `float lejos = smoothstep(uRadio * 0.25, uRadio * 1.4, distance(vMundo, uPunto));
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.10, 1.07, 1.05), vec3(0.72, 0.62, 0.70), lejos), uFoco);
        vec3 hasta = vMundo - cameraPosition;
        float cerca = exp(-dot(hasta, hasta) / 60.0);
        vec3 cara = abs(normalize(cross(dFdx(vMundo), dFdy(vMundo))));
        vec2 plano = cara.y > 0.6 ? vMundo.xz : cara.x > cara.z ? vMundo.zy : vMundo.xy;
        diffuseColor.rgb *= 1.0 + (texture2D(uGrano, plano * 3.1).r - 0.5) * 0.20 * cerca;
        ${bruma ? `// Warm dust in the air, from where the camera stands; the crater beyond the window carries its own.
        float velo = (1.0 - exp(-length(hasta) / 320.0)) * step(-99.0, vMundo.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.69, 0.32, 0.24) * mix(1.0, 0.7, uFoco), velo);` : ""}
        // Same finish as the title picture: fuller colour and a deeper middle, judged as the eye sees it.
        vec3 visto = pow(clamp(diffuseColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
        visto = clamp(mix(vec3(dot(visto, vec3(0.333))), visto, 1.15) * 1.045 - 0.045, 0.0, 1.0);
        vec3 v = mix(visto, visto * visto * (3.0 - 2.0 * visto), ${bruma ? "0.42" : "0.22"});
        ${PINTA}
        diffuseColor.rgb = pow(max(v, 0.0), vec3(2.2));`);
    };
    m.customProgramCacheKey = () => `llegada-${bruma}`;
    return m;
  };
}
