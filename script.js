// ==========================================
// ESTADO DA APLICAÇÃO E LOCALSTORAGE
// ==========================================
let registros = JSON.parse(localStorage.getItem('cafeRegistros')) || [];
let chartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    configurarDataAtual();
    renderizarDados();
    
    // Listeners do Form
    document.getElementById('valor-saco').addEventListener('input', calcularTotaisForm);
    document.getElementById('qtd-sacos').addEventListener('input', calcularTotaisForm);
    document.getElementById('qtd-pessoas').addEventListener('input', calcularTotaisForm);
    document.getElementById('form-registro').addEventListener('submit', salvarRegistro);
    document.getElementById('btn-cancelar').addEventListener('click', cancelarEdicao);
    
    // Listeners de Filtros
    document.getElementById('busca').addEventListener('input', renderizarDados);
    document.getElementById('filtro-mes').addEventListener('change', renderizarDados);
    document.getElementById('btn-limpar-filtros').addEventListener('click', limparFiltros);

    // Listeners do Fechamento Semanal
    document.getElementById('fechamento-inicio').addEventListener('change', calcularFechamentoSemanal);
    document.getElementById('fechamento-fim').addEventListener('change', calcularFechamentoSemanal);
});

// ==========================================
// CÁLCULOS AUTOMÁTICOS DO FORMULÁRIO
// ==========================================
function configurarDataAtual() {
    const headerData = document.getElementById('data-header');
    headerData.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('data').valueAsDate = new Date();
}

function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcularTotaisForm() {
    const valorSaco = parseFloat(document.getElementById('valor-saco').value) || 0;
    const qtdSacos = parseFloat(document.getElementById('qtd-sacos').value) || 0;
    const qtdPessoas = parseInt(document.getElementById('qtd-pessoas').value) || 1;

    const totalDia = valorSaco * qtdSacos;
    const valorPessoa = totalDia / qtdPessoas;

    document.getElementById('calc-total').textContent = formatarMoeda(totalDia);
    document.getElementById('calc-pessoa').textContent = formatarMoeda(valorPessoa);
}

// ==========================================
// OPERAÇÕES DO BANCO DE DADOS (CRUD)
// ==========================================
function salvarRegistro(e) {
    e.preventDefault();

    const idInput = document.getElementById('registro-id').value;
    const data = document.getElementById('data').value;
    const valorSaco = parseFloat(document.getElementById('valor-saco').value);
    const qtdSacos = parseFloat(document.getElementById('qtd-sacos').value);
    const qtdPessoas = parseInt(document.getElementById('qtd-pessoas').value);
    
    const total = valorSaco * qtdSacos;
    const porPessoa = total / qtdPessoas;

    const novoRegistro = {
        id: idInput ? idInput : Date.now().toString(),
        data,
        valorSaco,
        qtdSacos,
        qtdPessoas,
        total,
        porPessoa
    };

    if (idInput) {
        const index = registros.findIndex(r => r.id === idInput);
        registros[index] = novoRegistro;
        cancelarEdicao();
    } else {
        registros.push(novoRegistro);
    }

    registros.sort((a, b) => new Date(b.data) - new Date(a.data));
    localStorage.setItem('cafeRegistros', JSON.stringify(registros));
    
    document.getElementById('form-registro').reset();
    document.getElementById('data').valueAsDate = new Date();
    calcularTotaisForm();
    renderizarDados();
    calcularFechamentoSemanal();
}

function excluirRegistro(id) {
    if (confirm('Excluir este registro permanentemente?')) {
        registros = registros.filter(r => r.id !== id);
        localStorage.setItem('cafeRegistros', JSON.stringify(registros));
        renderizarDados();
        calcularFechamentoSemanal();
    }
}

function editarRegistro(id) {
    const registro = registros.find(r => r.id === id);
    if (!registro) return;

    document.getElementById('registro-id').value = registro.id;
    document.getElementById('data').value = registro.data;
    document.getElementById('valor-saco').value = registro.valorSaco;
    document.getElementById('qtd-sacos').value = registro.qtdSacos;
    document.getElementById('qtd-pessoas').value = registro.qtdPessoas;

    calcularTotaisForm();
    
    document.getElementById('btn-cancelar').classList.remove('hidden');
    document.getElementById('btn-salvar').innerHTML = '<i class="fa-solid fa-pen"></i> Atualizar Lançamento';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicao() {
    document.getElementById('form-registro').reset();
    document.getElementById('registro-id').value = '';
    document.getElementById('data').valueAsDate = new Date();
    document.getElementById('btn-cancelar').classList.add('hidden');
    document.getElementById('btn-salvar').innerHTML = '<i class="fa-solid fa-save"></i> Salvar Lançamento';
    calcularTotaisForm();
}

// ==========================================
// CÁLCULO DE FECHAMENTO DA SEMANA
// ==========================================
function calcularFechamentoSemanal() {
    const inicio = document.getElementById('fechamento-inicio').value;
    const fim = document.getElementById('fechamento-fim').value;
    const container = document.getElementById('resultados-fechamento');

    if (!inicio || !fim) {
        container.innerHTML = '<p class="mensagem-vazio">Selecione o período para calcular o fechamento da semana.</p>';
        return;
    }

    // Filtra registros compreendidos no período selecionado
    const registrosSemana = registros.filter(r => r.data >= inicio && r.data <= fim);

    if (registrosSemana.length === 0) {
        container.innerHTML = '<p class="mensagem-vazio">Nenhum registro encontrado nesta semana.</p>';
        return;
    }

    let somaSacosSemana = 0;
    let somaDinheiroTotal = 0;
    let somaPorPessoaSemana = 0;

    registrosSemana.forEach(r => {
        somaSacosSemana += r.qtdSacos;
        somaDinheiroTotal += r.total;
        somaPorPessoaSemana += r.porPessoa; // Soma a cota de um trabalhador individual dia após dia
    });

    container.innerHTML = `
        <div class="bloco-fechamento-item">
            <span>Total de Sacos Apunhado:</span>
            <span>${somaSacosSemana.toLocaleString('pt-BR')} sacos</span>
        </div>
        <div class="bloco-fechamento-item">
            <span>Valor Total Bruto:</span>
            <span>${formatarMoeda(somaDinheiroTotal)}</span>
        </div>
        <div class="bloco-fechamento-item" style="border-top: 2px solid var(--cafe-escuro); margin-top: 5px; padding-top: 10px;">
            <span style="color: var(--azul-destaque);">PAGAR POR PESSOA NA SEMANA:</span>
            <span style="color: var(--azul-destaque); font-size: 1.3rem; font-weight: bold;">${formatarMoeda(somaPorPessoaSemana)}</span>
        </div>
    `;
}

// ==========================================
// FILTROS, TABELA E RENDERIZAÇÃO
// ==========================================
function limparFiltros() {
    document.getElementById('busca').value = '';
    document.getElementById('filtro-mes').value = '';
    renderizarDados();
}

function obterDadosFiltrados() {
    const busca = document.getElementById('busca').value.toLowerCase();
    const filtroMes = document.getElementById('filtro-mes').value;

    return registros.filter(r => {
        const passaMes = filtroMes ? r.data.substring(0, 7) === filtroMes : true;
        const dataBr = r.data.split('-').reverse().join('/');
        const passaBusca = dataBr.includes(busca) || r.qtdSacos.toString().includes(busca);
        return passaMes && passaBusca;
    });
}

function renderizarDados() {
    const dados = obterDadosFiltrados();
    const tbody = document.getElementById('tbody-registros');
    const msgVazio = document.getElementById('mensagem-vazio');
    const tabela = document.getElementById('tabela-registros');

    tbody.innerHTML = '';

    if (dados.length === 0) {
        msgVazio.classList.remove('hidden');
        tabela.classList.add('hidden');
        atualizarDashboard(0, 0);
        atualizarGrafico([]);
        return;
    }

    msgVazio.classList.add('hidden');
    tabela.classList.remove('hidden');

    let totalSacos = 0, totalPessoas = 0, somaTotal = 0;

    dados.forEach(r => {
        totalSacos += r.qtdSacos;
        totalPessoas += r.qtdPessoas;
        somaTotal += r.total;

        const dataBr = r.data.split('-').reverse().join('/');
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${dataBr}</strong></td>
            <td>${formatarMoeda(r.valorSaco)}</td>
            <td>${r.qtdSacos.toLocaleString('pt-BR')}</td>
            <td>${r.qtdPessoas}</td>
            <td>${formatarMoeda(r.total)}</td>
            <td class="col-pessoa">${formatarMoeda(r.porPessoa)}</td>
            <td>
                <button onclick="editarRegistro('${r.id}')" class="btn-acao btn-edit" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button onclick="excluirRegistro('${r.id}')" class="btn-acao btn-delete" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('rodape-sacos').innerHTML = `<strong>${totalSacos.toLocaleString('pt-BR')}</strong>`;
    document.getElementById('rodape-pessoas').innerHTML = `<strong>${totalPessoas}</strong>`;
    document.getElementById('rodape-total').innerHTML = `<strong>${formatarMoeda(somaTotal)}</strong>`;

    atualizarDashboard(totalSacos, somaTotal);
    atualizarGrafico(dados);
}

function atualizarDashboard(sacos, total) {
    document.getElementById('dash-lucro').textContent = formatarMoeda(total);
    document.getElementById('dash-sacos').textContent = sacos.toLocaleString('pt-BR');
}

function atualizarGrafico(dados) {
    const ctx = document.getElementById('graficoGanhos').getContext('2d');
    if (chartInstance) chartInstance.destroy();

    const dadosOrdenados = [...dados].reverse();
    const labels = dadosOrdenados.map(d => d.data.split('-').reverse().slice(0,2).join('/'));
    const valores = dadosOrdenados.map(d => d.total);

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ganhos por Dia (R$)',
                data: valores,
                borderColor: '#5d4037',
                backgroundColor: 'rgba(93, 64, 55, 0.15)',
                borderWidth: 2,
                fill: true,
                tension: 0.2
            }]
        },
        options: { responsive: true }
    });
}

// ==========================================
// EXPORTAR PDF
// ==========================================
function exportarPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const dados = obterDadosFiltrados();
    
    if (dados.length === 0) return alert("Nenhum registro para exportar.");

    doc.setFillColor(93, 64, 55);
    doc.rect(0, 0, 210, 25, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("AgroCafé - Relatório Geral", 105, 16, null, null, "center");

    const corpoTabela = dados.map(r => [
        r.data.split('-').reverse().join('/'),
        formatarMoeda(r.valorSaco),
        r.qtdSacos,
        r.qtdPessoas,
        formatarMoeda(r.total),
        formatarMoeda(r.porPessoa)
    ]);

    doc.autoTable({
        startY: 35,
        head: [['Data', 'V. Saco', 'Sacos', 'Pessoas', 'Total', 'Por Pessoa']],
        body: corpoTabela,
        theme: 'striped',
        headStyles: { fillColor: [62, 39, 35] },
        columnStyles: {
            5: { fontStyle: 'bold', textColor: [13, 71, 161] }
        }
    });

    doc.save(`colheita-cafe-relatorio.pdf`);
}
