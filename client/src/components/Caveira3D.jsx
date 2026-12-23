import React, { useEffect, useRef, useState } from 'react';
import logo from '../assets/logo-skull.png';

// =============================================
//  Caveira 3D da tela de login
// =============================================
// O modelo é um relevo (quase plano na profundidade), então não gira 360°:
// faz um balanço lento de ±26°, flutua bem de leve e inclina um pouco seguindo
// o mouse/dedo. Vinho envernizado com olhos acesos em vermelho — limpo, sem pulsar.
// - three.js é carregado só aqui (chunk separado), depois que a tela aparece.
// - Sem WebGL, ou enquanto carrega: mostra a caveira PNG de sempre.
// - "Reduzir movimento": a caveira fica parada, levemente virada.
// - Aba escondida / fora da tela: a animação para (economiza bateria).
// =============================================

export default function Caveira3D({ className = '' }) {
  const caixa = useRef(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return undefined;
    let cancelado = false;
    let limpar = () => {};

    (async () => {
      const teste = document.createElement('canvas');
      if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return;

      const THREE = await import('three');
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      if (cancelado) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(2); // quadro pequeno: renderiza em dobro para bordas lisas mesmo em telas 1x
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      el.appendChild(renderer.domElement);

      const cena = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      // Ambiente de reflexo com a cara do app: estúdio escuro com painéis vermelhos
      // (o vidro vermelho da interface) e uma faixa de luz branca na diagonal
      // (as faixas de brilho do ícone). É isso que a caveira reflete — nada de cinza neutro.
      const estudio = new THREE.Scene();
      estudio.background = new THREE.Color(0x0b0a0a);
      const painel = (cor, forca, w, h, pos, rot) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
        m.position.set(...pos); m.rotation.set(...rot); estudio.add(m);
      };
      painel(0xe8001d, 2.2, 14, 8, [0, 0, -7], [0, 0, 0]);               // fundo vermelho
      painel(0xb00018, 1.6, 10, 8, [-7, 0, 0], [0, Math.PI / 2, 0]);     // lateral esquerda
      painel(0xff2a40, 1.8, 10, 8, [7, 0, 0], [0, -Math.PI / 2, 0]);     // lateral direita
      painel(0xffffff, 4, 3.4, 16, [-1.6, 1.5, 6], [0, Math.PI, 0.62]);  // faixa de brilho (de frente, na diagonal — como no ícone)
      painel(0xffd0d6, 2.2, 1.2, 16, [2.4, 1.5, 6], [0, Math.PI, 0.62]); // faixa fina, rosada
      painel(0xffffff, 3, 6, 1.2, [0, 6.5, 2], [Math.PI / 2, 0, 0]);     // luz de cima (topo do crânio)
      painel(0x2a0004, 1, 16, 16, [0, -6, 0], [-Math.PI / 2, 0, 0]);     // chão escuro
      const ambiente = pmrem.fromScene(estudio, 0.02).texture;
      cena.environment = ambiente;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 0, 4.6);

      // Luz principal de cima/esquerda + contorno quente por trás (separa do fundo vermelho)
      const chave = new THREE.DirectionalLight(0xffffff, 2.3);
      chave.position.set(-3.2, 2.4, 2.2); // mais de lado: realça olhos, nariz e dentes
      const contorno = new THREE.DirectionalLight(0xffd6d6, 1.4);
      contorno.position.set(2.5, 1.2, -3);
      cena.add(chave, contorno, new THREE.HemisphereLight(0xfff4f0, 0x2a0004, 0.35));

      const gltf = await new GLTFLoader().loadAsync('/3d/caveira.glb');
      if (cancelado) { renderer.dispose(); pmrem.dispose(); return; }

      // Vinho envernizado: o vermelho da marca levado quase ao preto, refletindo o vidro
      // vermelho do app. Um único destaque: os olhos acesos no vermelho da marca.
      // (descartados: branco fosco "inflado", prata/cromo neutro, esmalte branco rosado)
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x1c0307, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05,
        sheen: 0.35, sheenColor: new THREE.Color(0x5a0614),
      });
      const OLHO = new THREE.Color(0xff0418);
      material.onBeforeCompile = (sh) => {
        sh.uniforms.corOlho = { value: OLHO };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', 'attribute float brilho;\nvarying float vBrilho;\n#include <common>')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBrilho = brilho;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', 'uniform vec3 corOlho;\nvarying float vBrilho;\n#include <common>')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += corOlho * vBrilho * 1.5;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.0, 0.02), vBrilho);');
      };
      cena.environmentIntensity = 0.85;
      renderer.toneMappingExposure = 1.05;

      // Marca os olhos: vértices nas órbitas (região conhecida do modelo), mais fundo = mais aceso.
      const marcarOlhos = (geo) => {
        const pos = geo.attributes.position;
        const b = new Float32Array(pos.count);
        const suave = (a, z, x) => { const t = Math.min(1, Math.max(0, (x - a) / (z - a))); return t * t * (3 - 2 * t); };
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const ax = Math.abs(x);
          if (y < 0.02 || y > 0.4 || ax < 0.2 || ax > 0.8) continue;
          const borda = suave(0.02, 0.07, y) * suave(0.4, 0.33, y) * suave(0.2, 0.26, ax) * suave(0.8, 0.72, ax);
          b[i] = suave(0.035, -0.03, z) * borda;
        }
        geo.setAttribute('brilho', new THREE.BufferAttribute(b, 1));
      };
      const grupo = new THREE.Group();
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.computeVertexNormals();
          marcarOlhos(o.geometry);
          o.material = material;
        }
      });
      // centraliza e normaliza a altura em 2 unidades
      const caixaModelo = new THREE.Box3().setFromObject(gltf.scene);
      const centro = caixaModelo.getCenter(new THREE.Vector3());
      const tamanho = caixaModelo.getSize(new THREE.Vector3());
      gltf.scene.position.sub(centro);
      grupo.add(gltf.scene);
      grupo.scale.setScalar(2 / tamanho.y);
      cena.add(grupo);

      const ajustar = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      ajustar();
      const ro = new ResizeObserver(ajustar);
      ro.observe(el);

      const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const alvo = { x: 0, y: 0 };
      const atual = { x: 0, y: 0 };
      const mover = (e) => {
        const p = e.touches?.[0] || e;
        alvo.x = (p.clientX / window.innerWidth - 0.5) * 2;
        alvo.y = (p.clientY / window.innerHeight - 0.5) * 2;
      };
      if (!reduzir) window.addEventListener('pointermove', mover, { passive: true });

      let visivel = true;
      const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
      io.observe(el);

      const relogio = new THREE.Clock();
      let quadro = 0;
      const desenhar = () => {
        quadro = requestAnimationFrame(desenhar);
        if (!visivel || document.hidden) return;
        const t = relogio.getElapsedTime();
        atual.x += (alvo.x - atual.x) * 0.05;
        atual.y += (alvo.y - atual.y) * 0.05;
        grupo.rotation.y = Math.sin(t * 0.32) * 0.45 + atual.x * 0.18;
        grupo.rotation.x = atual.y * 0.1 + Math.sin(t * 0.21) * 0.03;
        grupo.position.y = Math.sin(t * 0.75) * 0.035;
        el.style.setProperty('--flutua', String(grupo.position.y));
        renderer.render(cena, camera);
      };

      if (reduzir) {
        grupo.rotation.y = -0.28;
        renderer.render(cena, camera);
      } else {
        desenhar();
      }
      setPronto(true);

      limpar = () => {
        cancelAnimationFrame(quadro);
        window.removeEventListener('pointermove', mover);
        ro.disconnect();
        io.disconnect();
        gltf.scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
        material.dispose();
        ambiente.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch((err) => console.warn('Caveira 3D indisponível:', err));

    return () => { cancelado = true; limpar(); };
  }, []);

  return (
    <div className={`caveira3d ${pronto ? 'pronta' : ''} ${className}`} ref={caixa}>
      <img className="caveira3d-fallback" src={logo} alt="" width="150" height="170" />
      <span className="caveira3d-sombra" aria-hidden="true" />
    </div>
  );
}
