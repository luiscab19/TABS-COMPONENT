class TabComponent extends HTMLElement {
    constructor() {
        super();
        this.tabs = [];
        this.currentTabId = null;
        this.onClickTab = null;
        this.onClickPanel = null;
    }
    
    connectedCallback() {
        this.render();
        this.setupEventListeners();
    }
    
    static get observedAttributes() {
        return ['on-click-tab', 'on-click-panel'];
    }
    
    attributeChangedCallback(name, oldValue, newValue) {
        if (name === 'on-click-tab' && newValue) {
            this.onClickTab = new Function('tabId', newValue);
        }
        if (name === 'on-click-panel' && newValue) {
            this.onClickPanel = new Function('tabId', newValue);
        }
    }
    
    render() {
        this.innerHTML = `
            <div class="tabs-header" id="tabsHeader"></div>
            <div class="tab-indicator" id="tabIndicator"></div>
            <div class="tabs-content" id="tabsContent"></div>
        `;
        
        this.tabsHeader = this.querySelector('#tabsHeader');
        this.tabIndicator = this.querySelector('#tabIndicator');
        this.tabsContent = this.querySelector('#tabsContent');
    }
    
    setupEventListeners() {
        // Los event listeners se configuran en los métodos individuales
    }
    
    add(tabConfig) {
        const { id, title, content = '', disabled = false } = tabConfig;
        
        // Verificar si el ID ya existe
        if (this.tabs.find(tab => tab.id === id)) {
            console.warn(`Tab con ID "${id}" ya existe.`);
            return this;
        }
        
        // Crear tab en el header
        const tabElement = document.createElement('div');
        tabElement.className = `tab ${disabled ? 'disabled' : ''}`;
        tabElement.dataset.tabId = id;
        tabElement.textContent = title;
        
        // Agregar evento click al tab
        tabElement.addEventListener('click', () => {
            if (!disabled) {
                this.selectTab(id);
                if (this.onClickTab) this.onClickTab(id);
                
                // Disparar evento personalizado
                this.dispatchEvent(new CustomEvent('tab-click', {
                    detail: { tabId: id }
                }));
            }
        });
        
        this.tabsHeader.appendChild(tabElement);
        
        // Crear panel de contenido
        const panelElement = document.createElement('div');
        panelElement.className = 'tab-panel';
        panelElement.dataset.tabId = id;
        panelElement.innerHTML = content;
        
        // Agregar evento click al panel
        panelElement.addEventListener('click', () => {
            if (this.onClickPanel) this.onClickPanel(id);
            
            // Disparar evento personalizado
            this.dispatchEvent(new CustomEvent('panel-click', {
                detail: { tabId: id }
            }));
        });
        
        this.tabsContent.appendChild(panelElement);
        
        // Guardar referencia del tab
        this.tabs.push({
            id,
            title,
            element: tabElement,
            panel: panelElement,
            disabled
        });
        
        // Si es el primer tab, seleccionarlo
        if (this.tabs.length === 1 && !disabled) {
            this.selectTab(id);
        }
        
        // Actualizar indicador
        this.updateIndicator();
        
        return this;
    }
    
    addRow(config) {
        const { tabId, contentElement, elements, style = {} } = config;
        
        const tab = this.tabs.find(t => t.id === tabId);
        if (!tab) {
            console.warn(`Tab con ID "${tabId}" no encontrado.`);
            return this;
        }
        
        // Crear fila
        const row = document.createElement('div');
        row.className = 'row';
        
        // Aplicar estilos personalizados
        Object.keys(style).forEach(property => { 
            row.style[property] = style[property];
        });
        
        // Agregar display flex si hay gap o propiedades de flexbox
        if (style.gap || style['justify-content'] || style['align-items']) {
            row.style.display = 'flex';
        }
        
        // Manejar diferentes tipos de contenido
        if (contentElement instanceof HTMLElement) {
            row.appendChild(contentElement);
        } else if (Array.isArray(elements)) {
            elements.forEach(element => {
                if (element instanceof HTMLElement) {
                    row.appendChild(element);
                }
            });
        } else if (elements instanceof HTMLElement) {
            row.appendChild(elements);
        }
        
        tab.panel.appendChild(row);
        return this;
    }
    
    selectTab(tabId) {
        const tab = this.tabs.find(t => t.id === tabId);
        if (!tab || tab.disabled) return this;
        
        // Remover clase active de todos los tabs
        this.tabs.forEach(t => {
            t.element.classList.remove('active');
            t.panel.classList.remove('active');
        });
        
        // Agregar clase active al tab seleccionado
        tab.element.classList.add('active');
        tab.panel.classList.add('active');
        
        this.currentTabId = tabId;
        
        // Actualizar indicador
        this.updateIndicator();
        
        // Disparar evento de cambio de tab
        this.dispatchEvent(new CustomEvent('tab-change', {
            detail: { tabId: tabId, tabTitle: tab.title }
        }));
        
        return this;
    }

    delete(tabId) {
        const tabIndex = this.tabs.findIndex(t => t.id === tabId);
        if (tabIndex === -1) return this;
        
        const tab = this.tabs[tabIndex];
        
        // Remover elementos del DOM
        tab.element.remove();
        tab.panel.remove();
        
        // Remover del array
        this.tabs.splice(tabIndex, 1);
        
        // Si el tab eliminado era el actual, seleccionar otro
        if (this.currentTabId === tabId) {
            if (this.tabs.length > 0) {
                const enabledTab = this.tabs.find(t => !t.disabled);
                if (enabledTab) {
                    this.selectTab(enabledTab.id);
                } else {
                    this.currentTabId = null;
                }
            } else {
                this.currentTabId = null;
            }
        }
        
        // Actualizar indicador
        this.updateIndicator();
        
        return this;
    }
    
    show() {
        this.style.display = '';
        return this;
    }
    
    hide() {
        this.style.display = 'none';
        return this;
    }
    
    enableTab(tabId) {
        const tab = this.tabs.find(t => t.id === tabId);
        if (tab) {
            tab.disabled = false;
            tab.element.classList.remove('disabled');
        }
        return this;
    }

    disableTab(tabId) {
        const tab = this.tabs.find(t => t.id === tabId);
        if (tab) {
            tab.disabled = true;
            tab.element.classList.add('disabled');
            
            if (this.currentTabId === tabId) {
                const enabledTab = this.tabs.find(t => !t.disabled);
                if (enabledTab) {
                    this.selectTab(enabledTab.id);
                } else {
                    this.currentTabId = null;
                }
            }
        }
        return this;
    }
    
    updateIndicator() { 
        
    // Método para actualizar la posición del indicador visual
    if (!this.currentTabId) {
        this.tabIndicator.style.width = '0';
        this.tabIndicator.style.opacity = '0';
        return;
    }
    
    const currentTab = this.tabs.find(t => t.id === this.currentTabId);
    if (currentTab && currentTab.element) {
        const tabRect = currentTab.element.getBoundingClientRect();
        const headerRect = this.tabsHeader.getBoundingClientRect();
        
        // Asegurar que el indicador sea visible
        this.tabIndicator.style.opacity = '1';
        
        // Calcular posición y tamaño (90% del ancho del tab)
        const indicatorWidth = tabRect.width * 0.9;
        const indicatorLeft = (tabRect.left - headerRect.left) + (tabRect.width - indicatorWidth) / 2;
        
        this.tabIndicator.style.width = `${indicatorWidth}px`;
        this.tabIndicator.style.left = `${indicatorLeft}px`;
        this.tabIndicator.style.bottom = '0';
    }
}
    
    // Getters y setters
    get title() {
        const currentTab = this.tabs.find(t => t.id === this.currentTabId);
        return currentTab ? currentTab.title : '';
    }
    
    set title(newTitle) {
        const currentTab = this.tabs.find(t => t.id === this.currentTabId);
        if (currentTab) {
            currentTab.title = newTitle;
            currentTab.element.textContent = newTitle;
            this.updateIndicator();
        }
    }
    
    get currentTab() {
        return this.currentTabId;
    }
    
    set currentTab(tabId) {
        this.selectTab(tabId);
    }
}

// Registrar el Web Component
customElements.define('tab-component', TabComponent);