export function addTextAlongPath(layer: any, text: string, map: any) {
    if (!layer._path) return;

    const path = layer._path;
    const svg = path.closest('svg');
    if (!svg) return;

    // Vérifier la longueur du chemin pour éviter les labels sur chemins trop courts
    const pathLength = path.getTotalLength ? path.getTotalLength() : 0;
    const textLength = text.length * 7; // Estimation de la largeur du texte
    if (pathLength < textLength + 20) return; // Ignorer si le chemin est trop court

    // Créer un élément textPath SVG simple
    const pathId = `path-${Math.random().toString(36).substr(2, 9)}`;

    // Ajouter un ID au path pour le référencer
    path.id = pathId;

    // Créer l'élément text avec textPath
    const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textElement.style.fontFamily = 'sans-serif';
    textElement.style.fontSize = '10px';
    textElement.style.fontWeight = 'normal';
    textElement.style.fill = '#444444';
    textElement.style.stroke = '#ffffff';
    textElement.style.strokeWidth = '2px';
    textElement.style.paintOrder = 'stroke fill';
    textElement.style.letterSpacing = '0.3px';
    textElement.style.pointerEvents = 'none';
    textElement.style.userSelect = 'none';
    textElement.style.opacity = '0.85';

    const textPath = document.createElementNS('http://www.w3.org/2000/svg', 'textPath');
    textPath.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${pathId}`);
    textPath.setAttribute('startOffset', '50%');
    textPath.setAttribute('text-anchor', 'middle');
    textPath.setAttribute('method', 'align');
    textPath.setAttribute('spacing', 'auto');
    textPath.textContent = text;

    textElement.appendChild(textPath);
    svg.appendChild(textElement);

    // Stocker la référence pour le nettoyage
    if (!layer._textElements) layer._textElements = [];
    layer._textElements.push(textElement);
}

export function removeTextFromPath(layer: any) {
    if (layer._textElements) {
        layer._textElements.forEach((element: any) => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
        });
        layer._textElements = [];
    }
}
