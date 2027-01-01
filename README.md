# SOPA

PWA de sopa de letras em português europeu. Ficheiros estáticos, sem compilação.

## Publicar (GitHub Pages)

1. Cria um repositório e envia todos os ficheiros desta pasta para a raiz.
2. Em Settings > Pages, escolhe «Deploy from a branch», ramo `main`, pasta `/ (root)`.
3. Abre o endereço no Safari do iPhone: Partilhar > Adicionar ao ecrã principal.
4. Abre a app uma vez com internet e confirma em (i) que OFFLINE diz PRONTO.

## Lançar uma atualização

Altera os ficheiros e sobe o número `versao` em `version.json` e os três `?v=` em `index.html` (evitam que o navegador reutilize ficheiros antigos). A app compara-o no arranque e atualiza-se.
Se criares ficheiros novos, junta-os à lista `ficheiros`.
