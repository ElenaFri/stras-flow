export function addTextAlongPath(layer: any, text: string, map: any) {
    if (!layer._path) return;

    const path = layer._path;
    const svg = path.closest('svg');
    if (!svg) return;

    // Créer un élément textPath SVG simple
    const pathId = `path-${Math.random().toString(36).substr(2, 9)}`;

    // Ajouter un ID au path pour le référencer
    path.id = pathId;

    // Créer l'élément text avec textPath
    const textElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textElement.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    textElement.style.fontSize = map.getZoom() > 16 ? '12px' : '11px';
    textElement.style.fontWeight = 'bold';
    textElement.style.fill = '#2c3e50';
    textElement.style.stroke = 'rgba(255,255,255,0.9)';
    textElement.style.strokeWidth = '3px';
    textElement.style.paintOrder = 'stroke fill';
    textElement.style.letterSpacing = '0.3px';
    textElement.style.pointerEvents = 'none';

    const textPath = document.createElementNS('http://www.w3.org/2000/svg', 'textPath');
    textPath.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${pathId}`);
    textPath.setAttribute('startOffset', '50%');
    textPath.setAttribute('text-anchor', 'middle');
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
