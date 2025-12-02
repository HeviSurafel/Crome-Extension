let isEnabled = false;
let settings = {
  borderWidth: '3px',
  borderStyle: 'solid',
  showDimensions: true,
  colorMode: 'random'
};

let borderDiv = null;
let infoDiv = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  switch (request.action) {
    case "enable":
      enableInspector(request.settings);
      sendResponse({success: true});
      break;
      
    case "disable":
      disableInspector();
      sendResponse({success: true});
      break;
      
    case "updateSettings":
      settings = {...settings, ...request.settings};
      updateBorderStyle();
      sendResponse({success: true});
      break;
      
    case "getStatus":
      sendResponse({enabled: isEnabled});
      break;
  }
  return true;
});

// Generate color based on mode
function getColorForElement(element, colorMode) {
  switch (colorMode) {
    case 'tag':
      const tagColors = {
        'DIV': '#FF4444',        // Bright Red
        'SPAN': '#00A8FF',       // Bright Blue
        'P': '#FFAA00',          // Orange
        'A': '#00CC88',          // Green
        'BUTTON': '#AA66FF',     // Purple
        'IMG': '#FF66AA',        // Pink
        'INPUT': '#44AAFF',      // Light Blue
        'FORM': '#FF8800',       // Dark Orange
        'UL': '#FF4488',         // Magenta
        'LI': '#00CCCC',         // Cyan
        'TABLE': '#8844FF',      // Violet
        'TD': '#FFCC00',         // Gold
        'TH': '#FF6600',         // Dark Orange
        'H1': '#FF0066',         // Hot Pink
        'H2': '#0099FF',         // Sky Blue
        'H3': '#00DD88',         // Lime Green
        'H4': '#FF9900',         // Amber
        'H5': '#CC66FF',         // Light Purple
        'H6': '#FF5566',         // Coral
        'SECTION': '#FF7700',    // Dark Amber
        'HEADER': '#FF3366',     // Rose
        'FOOTER': '#00AAFF',     // Azure
        'NAV': '#FF66CC',        // Pink Purple
        'MAIN': '#00CC99',       // Mint
        'ARTICLE': '#FF9933',    // Peach
        'ASIDE': '#9966FF'       // Lavender
      };
      return tagColors[element.tagName] || getBorderColor();
      
    case 'depth':
      const depth = getElementDepth(element);
      const depthColors = [
        '#FF3333', '#33AAFF', '#FFCC00', '#00CC66',
        '#CC66FF', '#FF6666', '#66CCFF', '#FFDD44'
      ];
      return depthColors[depth % depthColors.length];
      
    default: // random
      return getBorderColor();
  }
}

function getBorderColor() {
  const colors = [
    '#FF3333', '#33AAFF', '#FFCC00', '#00CC66',
    '#CC66FF', '#FF6666', '#66CCFF', '#FFDD44',
    '#FF44AA', '#44FFAA', '#AA44FF', '#FFFF44',
    '#FF8844', '#44FFDD', '#DD44FF', '#FF4444'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

function getElementDepth(element) {
  let depth = 0;
  let current = element;
  while (current.parentElement) {
    depth++;
    current = current.parentElement;
  }
  return Math.min(depth, 7); // Cap at 7 for color array
}

function enableInspector(newSettings) {
  if (isEnabled) return;
  
  settings = {...settings, ...newSettings};
  isEnabled = true;
  
  // Create border div
  borderDiv = document.createElement('div');
  borderDiv.id = 'element-inspector-border';
  updateBorderStyle();
  borderDiv.style.display = 'none';
  document.body.appendChild(borderDiv);
  
  // Create info div
  infoDiv = document.createElement('div');
  infoDiv.id = 'element-inspector-info';
  infoDiv.style.cssText = `
    position: fixed;
    background: rgba(0, 0, 0, 0.85);
    color: white;
    padding: 8px 12px;
    border-radius: 6px;
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 12px;
    z-index: 10001;
    pointer-events: none;
    display: none;
    max-width: 300px;
    white-space: nowrap;
    backdrop-filter: blur(4px);
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    line-height: 1.4;
  `;
  document.body.appendChild(infoDiv);
  
  // Add event listeners
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('click', handleClick, true);
}

function updateBorderStyle() {
  if (borderDiv) {
    borderDiv.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 10000;
      border-width: ${settings.borderWidth};
      border-style: ${settings.borderStyle};
      box-sizing: border-box;
      display: none;
      border-radius: 3px;
      box-shadow: 0 0 0 1px white, 0 0 0 2px rgba(0, 0, 0, 0.3);
    `;
  }
}

function disableInspector() {
  if (!isEnabled) return;
  
  isEnabled = false;
  
  // Remove event listeners
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('click', handleClick, true);
  
  // Remove divs
  if (borderDiv && borderDiv.parentNode) {
    borderDiv.parentNode.removeChild(borderDiv);
  }
  if (infoDiv && infoDiv.parentNode) {
    infoDiv.parentNode.removeChild(infoDiv);
  }
  
  borderDiv = null;
  infoDiv = null;
}

function handleMouseMove(e) {
  if (!isEnabled) return;
  
  const element = document.elementFromPoint(e.clientX, e.clientY);
  if (!element || element === borderDiv || element === infoDiv) {
    borderDiv.style.display = 'none';
    infoDiv.style.display = 'none';
    return;
  }
  
  const rect = element.getBoundingClientRect();
  
  // Skip very small elements (cursors, etc.)
  if (rect.width < 2 && rect.height < 2) {
    borderDiv.style.display = 'none';
    infoDiv.style.display = 'none';
    return;
  }
  
  const color = getColorForElement(element, settings.colorMode);
  
  // Position and style border div
  borderDiv.style.display = 'block';
  borderDiv.style.left = (rect.left + window.scrollX) + 'px';
  borderDiv.style.top = (rect.top + window.scrollY) + 'px';
  borderDiv.style.width = rect.width + 'px';
  borderDiv.style.height = rect.height + 'px';
  borderDiv.style.borderColor = color;
  
  // Update info div
  if (settings.showDimensions) {
    const tagName = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : '';
    
    // SAFELY handle className - FIXED HERE
    let classes = '';
    if (element.className && typeof element.className === 'string') {
      // Handle both string className and SVG className (which is an object)
      const classNameStr = String(element.className);
      if (classNameStr.trim()) {
        // Split only if it's a string with content
        classes = '.' + classNameStr.split(' ').join('.');
      }
    } else if (element.classList && element.classList.length > 0) {
      // Use classList API as fallback
      classes = '.' + Array.from(element.classList).join('.');
    }
    
    const colorHex = color.toUpperCase();
    
    infoDiv.style.display = 'block';
    infoDiv.style.left = (e.clientX + 20) + 'px';
    infoDiv.style.top = (e.clientY + 20) + 'px';
    
    infoDiv.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
        <div style="font-weight: bold; font-size: 13px;">${tagName}${id}${classes}</div>
        <div style="width: 14px; height: 14px; background: ${color}; border-radius: 2px; border: 1px solid rgba(255, 255, 255, 0.3);"></div>
      </div>
      <div style="display: grid; grid-template-columns: auto auto; gap: 4px 12px; font-size: 11px;">
        <span style="color: #aaa;">Width:</span>
        <span>${Math.round(rect.width)}px</span>
        <span style="color: #aaa;">Height:</span>
        <span>${Math.round(rect.height)}px</span>
        <span style="color: #aaa;">X:</span>
        <span>${Math.round(rect.left)}px</span>
        <span style="color: #aaa;">Y:</span>
        <span>${Math.round(rect.top)}px</span>
      </div>
      <div style="margin-top: 6px; font-size: 10px; color: #ccc;">
        Color: ${colorHex} • Click to inspect
      </div>
    `;
  } else {
    infoDiv.style.display = 'none';
  }
}

function handleClick(e) {
  if (!isEnabled) return;
  
  e.preventDefault();
  e.stopPropagation();
  
  const element = e.target;
  
  // Safely get className for logging
  let className = '';
  if (element.className) {
    if (typeof element.className === 'string') {
      className = element.className;
    } else if (element.className.baseVal) { // SVG element
      className = element.className.baseVal;
    } else {
      className = String(element.className);
    }
  }
  
  console.group('🔍 ELEMENT INSPECTOR');
  console.log('Element:', element);
  console.log('Tag:', element.tagName);
  console.log('ID:', element.id || '(none)');
  console.log('Classes:', className || '(none)');
  console.log('Dimensions:', {
    width: Math.round(element.getBoundingClientRect().width) + 'px',
    height: Math.round(element.getBoundingClientRect().height) + 'px',
    top: Math.round(element.getBoundingClientRect().top) + 'px',
    left: Math.round(element.getBoundingClientRect().left) + 'px'
  });
  console.log('Computed Styles:', window.getComputedStyle(element));
  console.groupEnd();
  
  // Visual feedback with border pulse
  const originalBorder = element.style.border;
  const originalTransition = element.style.transition;
  element.style.border = `${settings.borderWidth} ${settings.borderStyle} ${getColorForElement(element, 'random')}`;
  element.style.transition = 'border 0.3s ease';
  
  setTimeout(() => {
    element.style.border = originalBorder;
    element.style.transition = originalTransition;
  }, 300);
}