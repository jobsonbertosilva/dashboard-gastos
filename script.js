/* Dashboard de Gastos — dados persistem no localStorage */
(function () {
  'use strict';

  var STORAGE_KEY = 'gastos-dashboard-v1';

  var CATEGORIAS = {
    alimentacao: { nome: 'Alimentação', cor: 'var(--c-alimentacao)' },
    transporte:  { nome: 'Transporte',   cor: 'var(--c-transporte)' },
    moradia:     { nome: 'Moradia',      cor: 'var(--c-moradia)' },
    lazer:       { nome: 'Lazer',        cor: 'var(--c-lazer)' },
    saude:       { nome: 'Saúde',        cor: 'var(--c-saude)' },
    outros:      { nome: 'Outros',       cor: 'var(--c-outros)' }
  };

  var form = document.getElementById('form');
  var inputDesc = document.getElementById('descricao');
  var inputValor = document.getElementById('valor');
  var selectCat = document.getElementById('categoria');
  var selectFiltro = document.getElementById('filtro');
  var erroEl = document.getElementById('erro');
  var statTotal = document.getElementById('statTotal');
  var statQtd = document.getElementById('statQtd');
  var statMaior = document.getElementById('statMaior');
  var chartEl = document.getElementById('chart');
  var chartVazio = document.getElementById('chartVazio');
  var listaEl = document.getElementById('lista');
  var listaVazia = document.getElementById('listaVazia');
  var mesAtual = document.getElementById('mesAtual');

  var gastos = carregar();

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var lista = raw ? JSON.parse(raw) : [];
      return Array.isArray(lista) ? lista : [];
    } catch (e) {
      return [];
    }
  }

  function salvar() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gastos));
  }

  function parseValor(raw) {
    if (!raw) return NaN;
    return Number(String(raw).trim().replace('.', '').replace(',', '.'));
  }

  function formatBRL(v) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
  }

  function dataHoje() {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date());
  }

  function mostrarMes() {
    var agora = new Date();
    mesAtual.textContent = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(agora);
  }

  function mostrarErro(msg) {
    erroEl.textContent = msg;
    erroEl.hidden = false;
  }

  function render() {
    var filtro = selectFiltro.value;
    var visiveis = filtro === 'todas' ? gastos : gastos.filter(function (g) { return g.categoria === filtro; });

    // resumo usa TODOS os gastos
    var total = gastos.reduce(function (s, g) { return s + g.valor; }, 0);
    var maior = gastos.reduce(function (m, g) { return g.valor > m ? g.valor : m; }, 0);

    statTotal.textContent = formatBRL(total);
    statQtd.textContent = String(gastos.length);
    statMaior.textContent = gastos.length ? formatBRL(maior) : '—';

    // gráfico por categoria (sempre com todos os gastos)
    var porCat = {};
    gastos.forEach(function (g) {
      porCat[g.categoria] = (porCat[g.categoria] || 0) + g.valor;
    });
    var maiorCat = Object.keys(porCat).reduce(function (m, k) { return Math.max(m, porCat[k]); }, 0);

    chartEl.innerHTML = '';
    var temDados = maiorCat > 0;
    chartVazio.style.display = temDados ? 'none' : 'block';

    Object.keys(CATEGORIAS).forEach(function (key) {
      var valor = porCat[key] || 0;
      if (valor <= 0) return;
      var pct = maiorCat > 0 ? (valor / maiorCat) * 100 : 0;

      var row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML =
        '<span class="bar-row__name">' + CATEGORIAS[key].nome + '</span>' +
        '<span class="bar-row__track"><span class="bar-row__fill" style="width:' + pct + '%;background:' + CATEGORIAS[key].cor + '"></span></span>' +
        '<span class="bar-row__val">' + formatBRL(valor) + '</span>';
      chartEl.appendChild(row);
    });

    // lista (respeita o filtro)
    listaEl.innerHTML = '';
    listaVazia.style.display = visiveis.length ? 'none' : 'block';

    visiveis.slice().reverse().forEach(function (g) {
      var li = document.createElement('li');
      var cat = CATEGORIAS[g.categoria] || CATEGORIAS.outros;

      var dot = document.createElement('span');
      dot.className = 'lista__dot';
      dot.style.background = cat.cor;

      var meio = document.createElement('div');
      var pDesc = document.createElement('p');
      pDesc.className = 'lista__desc';
      pDesc.textContent = g.descricao;
      pDesc.title = g.descricao;
      var pMeta = document.createElement('p');
      pMeta.className = 'lista__meta';
      pMeta.textContent = cat.nome + ' · ' + g.data;
      meio.appendChild(pDesc);
      meio.appendChild(pMeta);

      var val = document.createElement('span');
      val.className = 'lista__val';
      val.textContent = formatBRL(g.valor);

      var del = document.createElement('button');
      del.className = 'lista__del';
      del.type = 'button';
      del.textContent = '✕';
      del.title = 'Remover gasto';
      del.setAttribute('aria-label', 'Remover ' + g.descricao);
      del.addEventListener('click', function () {
        gastos = gastos.filter(function (x) { return x.id !== g.id; });
        salvar();
        render();
      });

      li.appendChild(dot);
      li.appendChild(meio);
      li.appendChild(val);
      li.appendChild(del);
      listaEl.appendChild(li);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var descricao = inputDesc.value.trim();
    var valor = parseValor(inputValor.value);
    var categoria = selectCat.value;

    if (!descricao) return mostrarErro('Dê uma descrição pro gasto.');
    if (!isFinite(valor) || valor <= 0) return mostrarErro('Informe um valor válido (ex: 49,90).');

    erroEl.hidden = true;

    gastos.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      descricao: descricao,
      valor: Math.round(valor * 100) / 100,
      categoria: categoria,
      data: dataHoje()
    });

    salvar();
    form.reset();
    inputDesc.focus();
    render();
  });

  selectFiltro.addEventListener('change', render);

  mostrarMes();
  render();
})();
