# LUME Lab — RefScan v0.1.0

Protótipo independente de consulta de referências bíblicas em páginas físicas. Não altera o LUME, não pede login, não possui backend, Diário, IA generativa nem serviço de OCR externo.

## Executar

### Versão pronta
O ZIP de entrega inclui `dist/`, já compilado, incluindo a Bíblia, o worker WASM e a língua portuguesa. Não abra o index.html por `file://`; use um servidor HTTP:

```sh
python -m http.server 8080 --directory dist
```

Abra http://localhost:8080. Para a câmera e o cache offline no celular, use HTTPS (por exemplo GitHub Pages). Acesso por IP HTTP na rede local não é um contexto seguro para getUserMedia; use o seletor de fotografia como alternativa. No localhost, o navegador geralmente considera a origem segura.

### Desenvolvimento
Node.js 24, npm e Python 3 para ferramentas auxiliares.

```sh
npm ci
npm test
npm run dev
```

URL padrão: http://localhost:5173. Para gerar uma distribuição estática:
```sh
npm run build
npm run preview
```
A pasta public/ocr é regenerada a partir das dependências npm. A distribuição não solicita CDNs em tempo de execução.

## GitHub Pages (não publicado nesta entrega)

1. Crie um repositório independente, por exemplo `lume-lab-refscan`, e extraia o ZIP na raiz.
2. Faça commit dos arquivos-fonte (o .gitignore ignora node_modules, dist e o OCR gerado). A pasta public/data contém a BLIVRE e deve ser versionada.
3. No GitHub abra Settings → Pages → Build and deployment → Source: GitHub Actions.
4. Envie a branch main. O workflow .github/workflows/pages.yml executa os testes, build e publica dist. Não é necessário VPS. A base relativa do Vite e o escopo do service worker são projetados para subpastas de GitHub Pages.

## Uso
- Fotografar página: câmera traseira quando disponível, captura via vídeo, ou galeria. O aplicativo encerra a câmera ao capturar.
- OCR em português: Tesseract.js 6, modelo por best_int, Canvas com escala máxima de 2200 px, contraste opcional. Fotos são mantidas em memória durante a consulta, sem upload, registro persistente ou telemetria.
- Colar texto: digite ou cole referências, ou use a amostra fictícia. O parser atualiza os resultados imediatamente. Texto OCR editável.
- Referências válidas abrem uma janela com texto bíblico original; inválidas aparecem separadas.
- Sugestão explícita de correção C1 → Cl, não aplicada automaticamente.
- As métricas da captura são locais e podem ser exportadas em JSON (não incluem texto nem imagens). O tempo total inclui pré-processamento, inicialização e reconhecimento, não tempo para tirar a foto ou aquisição de permissões.
- Offline: a versão de produção instala um service worker que pré-carrega ~23 MB de recursos. Aguarde o indicador “Offline preparado” antes de desconectar. O cache pode ser removido pelo navegador por falta de espaço/limpeza. A versão de desenvolvimento não instala service worker.

## Origem e integridade da Bíblia
Edição oficial BLIVRE N4 (NT Nestle 1904), release 2018.2.0, publicada em 25/02/2018. 66 livros, 31.102 entradas. Autores: Diego Santos, Mario Sérgio e Marco Teles.
- Fonte: https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0
- Arquivo: https://github.com/blivre/BibliaLivre/releases/download/2018.2.0/bliv-n4_vpl.zip
- SHA-256 do ZIP: 676e8d1efea3f576f1ae716fc0b3b7b37085c3d59c5e72daaea409ae083968e5
- SHA-256 do JSON gerado: 029068628d809ea015b49565abc843ad5b092ab6465817e4f064c4bc58ff1d71
- Licença CC BY 3.0 BR, cópia em public/data/LICENCA-BLIVRE.md. A transformação é somente de formato VPL para JSON; não houve alteração editorial do texto. O importador reprodutível scripts/import-blivre.py verifica quantidade, linhas e duplicação. Não se trata necessariamente da mesma edição usada pelo LUME original.

## Parser
Os IDs correspondem ao VPL oficial. Reconhece nomes dos 66 livros, principais abreviações brasileiras, livro numerado com numeral árabe ou romano, ponto ou dois-pontos, capítulos e intervalos, continuação de capítulo após ponto e vírgula e versículos separados por vírgulas. Deduplica referências idênticas mantendo a ordem da primeira ocorrência. Exemplos:
- Cl 1.21; Rm 8.7 → 2 referências.
- Rm 1.19; 2.14, 15 → 3 referências.
- Jo 3.16,18,21 → 3 referências.
- 1Co 13.4-7 → um intervalo.
- Jo 3:16–4:2 → intervalo entre capítulos.
- Gn 1–3 → capítulos completos.
- Jo 3.16ss → mostra o v.16 e avisa que há continuação indeterminada.
- Rm 99.7 → inválida.

## Testes
```sh
npm test
node --experimental-strip-types scripts/benchmark-ocr.ts
```
A amostra tests/fixtures/pagina.png é uma página sintética original criada para o laboratório. O benchmark Node usa o mesmo motor Tesseract.js/WASM, modelo e parser, e grava benchmark-result.json.
O teste de navegador usa Python + Playwright e Chromium, servindo dist por HTTP local. Instale Playwright e seu Chromium no ambiente de teste, ou use CHROMIUM_PATH para apontar um navegador:
```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser-smoke.py
```
O resultado browser-result.json contém as medições. O teste de navegador emula viewport mobile, mas não é um celular real.

## Limitações e próximos testes
- Resultados iniciais de uma única foto sintética: não comprovam precisão em livros reais. O motor leu Cl como C1 em uma ocorrência. 8/9 referências corretas automaticamente e 9/9 após confirmação sugerida, sem referência extra nessa amostra.
- OCR pode trocar livros, números, pontuação ou perder citações. Uma referência errada pode corresponder a um versículo existente; validação estrutural não garante fidelidade ao papel. Compare com a imagem.
- Não implementa correção de perspectiva, curvatura de página, recorte automático, detecção de grifos, coluna múltipla robusta, notas manuscritas, OCR contínuo ao vivo, reordenação automática de colunas ou interpretação de `vv.`/contexto distante. `ss` não é interpretado como faixa arbitrária. Abreviações ambíguas podem gerar falso positivo; limites do parser devem ser ampliados com casos reais.
- Sem acesso a câmera física neste ambiente: permissões, foco, rotação e reabertura em Android/iOS precisam de teste real em HTTPS. A câmera implementada permite fallback para input capture.
- Performance varia com CPU, resolução e cache. Não é uma garantia de 5 s em celulares.
- A janela limita a exibição a 300 versos, informando truncamento.
- Os dados do scanner não são persistidos; exportação apenas das medições. A Bíblia e arquivos do aplicativo são cacheados, não as fotos.
- Próxima validação: 30–50 páginas de livros variados, anotação manual da lista correta de referências e medição de precisão/recall, falhas e latência em pelo menos Android e iPhone/iPad, antes de integrar ao LUME.

### Resultado verificado desta entrega
- Parser e base: 43/43 testes automatizados aprovados.
- TypeScript e build Vite: aprovados.
- Chromium em viewport mobile, servido em subdiretório: busca manual, popup BLIVRE, upload, OCR frio/quente, correção assistida, recarregamento offline e OCR offline aprovados.
- Câmera virtual do Chromium: abertura do stream, captura e encerramento verificados; não valida sensor físico.
- Consulte browser-result.json para tempos exatos. A avaliação de velocidade inclui processamento a partir de uma imagem sintética, não o ciclo humano de abrir o app, posicionar e fotografar o livro.
