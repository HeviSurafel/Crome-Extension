document.addEventListener('DOMContentLoaded', function() {
  const toggleBtn = document.getElementById('toggleBtn');
  const status = document.getElementById('status');
  
  // Check if elements exist before using them
  const borderWidth = document.getElementById('borderWidth');
  const borderStyle = document.getElementById('borderStyle');
  const showDimensions = document.getElementById('showDimensions');
  const colorMode = document.getElementById('colorMode');
  
  let isEnabled = false;
  
  // Only add event listeners if elements exist
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function() {
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (!tabs || tabs.length === 0) {
          console.error('No active tab found');
          return;
        }
        
        const currentTab = tabs[0];
        
        if (!isEnabled) {
          // Enable inspector
          chrome.tabs.sendMessage(currentTab.id, {
            action: "enable",
            settings: {
              // Use border settings if they exist, otherwise use defaults
              borderWidth: borderWidth ? borderWidth.value + 'px' : '3px',
              borderStyle: borderStyle ? borderStyle.value : 'solid',
              showDimensions: showDimensions ? showDimensions.checked : true,
              colorMode: colorMode ? colorMode.value : 'random'
            }
          }, function(response) {
            if (response && response.success) {
              isEnabled = true;
              toggleBtn.textContent = 'Disable Inspector';
              toggleBtn.classList.add('off');
              status.textContent = 'Inspector is active - hover over elements';
            }
          });
        } else {
          // Disable inspector
          chrome.tabs.sendMessage(currentTab.id, {action: "disable"}, function(response) {
            if (response && response.success) {
              isEnabled = false;
              toggleBtn.textContent = 'Enable Inspector';
              toggleBtn.classList.remove('off');
              status.textContent = 'Click Enable to start inspecting';
            }
          });
        }
      });
    });
  }
  
  // Add event listeners for settings if they exist
  if (borderWidth) {
    borderWidth.addEventListener('input', updateSettings);
  }
  
  if (borderStyle) {
    borderStyle.addEventListener('change', updateSettings);
  }
  
  if (showDimensions) {
    showDimensions.addEventListener('change', updateSettings);
  }
  
  if (colorMode) {
    colorMode.addEventListener('change', updateSettings);
  }
  
  function updateSettings() {
    if (isEnabled) {
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (!tabs[0]) return;
        
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "updateSettings",
          settings: {
            borderWidth: borderWidth ? borderWidth.value + 'px' : '3px',
            borderStyle: borderStyle ? borderStyle.value : 'solid',
            showDimensions: showDimensions ? showDimensions.checked : true,
            colorMode: colorMode ? colorMode.value : 'random'
          }
        });
      });
    }
  }
  
  // Check current status
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    if (!tabs[0]) return;
    
    chrome.tabs.sendMessage(tabs[0].id, {action: "getStatus"}, function(response) {
      if (response && response.enabled) {
        isEnabled = true;
        toggleBtn.textContent = 'Disable Inspector';
        toggleBtn.classList.add('off');
        status.textContent = 'Inspector is active - hover over elements';
      }
    });
  });
});