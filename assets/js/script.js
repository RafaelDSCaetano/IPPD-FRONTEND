const API_BASE = 'http://localhost:3000';
const TASKS_URL = `${API_BASE}/tasks`;
const PRODUCTS_URL = `${API_BASE}/products`;

// ELEMENTOS GERAIS
const message = document.querySelector('#message');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// ELEMENTOS — TAREFAS
const taskForm = document.querySelector('#task-form');
const taskList = document.querySelector('#task-list');
const refreshTasksButton = document.querySelector('#refresh-tasks-button');
const editTaskModal = document.querySelector('#edit-task-modal');
const editTaskForm = document.querySelector('#edit-task-form');
const cancelEditTaskButton = document.querySelector('#cancel-edit-task');

// ELEMENTOS — PRODUTOS
const productForm = document.querySelector('#product-form');
const productList = document.querySelector('#product-list');
const refreshProductsButton = document.querySelector('#refresh-products-button');
const editProductModal = document.querySelector('#edit-product-modal');
const editProductForm = document.querySelector('#edit-product-form');
const cancelEditProductButton = document.querySelector('#cancel-edit-product');

// ========================================
// COMUNICAÇÃO COM A API
// ========================================

async function requisicaoAPI(url, options = {}) {
  const resposta = await fetch(url, options);
  const conteudo = await resposta.text();

  let dados = null;
  if (conteudo) {
    try {
      dados = JSON.parse(conteudo);
    } catch {
      dados = conteudo;
    }
  }

  if (!resposta.ok) {
    const detalhe = dados?.message || 'Erro na comunicação com a API';
    throw new Error(detalhe);
  }

  return dados;
}

// ========================================
// UTILITÁRIOS
// ========================================

function mostrarMensagem(texto, isErro = false) {
  message.textContent = texto;
  message.classList.toggle('erro', isErro);
}

function criarBotao(texto, classe, acao, desabilitado = false) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = texto;
  botao.className = classe;
  botao.disabled = desabilitado;
  botao.addEventListener('click', acao);
  return botao;
}

// ========================================
// NAVEGAÇÃO POR ABAS
// ========================================

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const destino = btn.dataset.tab;

    tabButtons.forEach((b) => b.classList.remove('active'));
    tabContents.forEach((c) => c.classList.remove('active'));

    btn.classList.add('active');
    document.querySelector(`#tab-${destino}`).classList.add('active');
    mostrarMensagem('');
  });
});

// ========================================
// MÓDULO 1: TAREFAS (/tasks)
// ========================================

function validarTarefa(descricao, inicio, fim) {
  if (!descricao.trim()) {
    mostrarMensagem('Informe a descrição da tarefa.', true);
    return false;
  }
  if (!Number.isFinite(inicio) || !Number.isFinite(fim)) {
    mostrarMensagem('Informe valores válidos para o intervalo.', true);
    return false;
  }
  if (inicio > fim) {
    mostrarMensagem('O início deve ser menor ou igual ao fim.', true);
    return false;
  }
  return true;
}

async function carregarTarefas() {
  try {
    const tarefas = await requisicaoAPI(TASKS_URL);
    taskList.innerHTML = '';

    if (!tarefas || tarefas.length === 0) {
      const vazio = document.createElement('p');
      vazio.textContent = 'Nenhuma tarefa cadastrada.';
      taskList.appendChild(vazio);
      return;
    }

    tarefas.forEach((tarefa) => {
      const card = document.createElement('div');
      card.className = 'card';

      const titulo = document.createElement('h3');
      titulo.textContent = `#${tarefa.id} — ${tarefa.descricao}`;

      const intervalo = document.createElement('p');
      intervalo.textContent = `Intervalo: ${tarefa.inicio} até ${tarefa.fim}`;

      const status = document.createElement('p');
      status.textContent = `Status: ${tarefa.status}`;

      const botaoEditar = criarBotao('Editar', 'btn-editar', () =>
        abrirEdicaoTarefa(tarefa),
      );

      const botaoProcessando = criarBotao(
        'Marcar como processando',
        'btn-processando',
        () => atualizarStatusTarefa(tarefa.id, 'PROCESSANDO'),
        tarefa.status === 'PROCESSANDO',
      );

      const botaoConcluida = criarBotao(
        'Marcar como concluída',
        'btn-concluida',
        () => atualizarStatusTarefa(tarefa.id, 'CONCLUIDA'),
        tarefa.status === 'CONCLUIDA',
      );

      const botaoExcluir = criarBotao('Excluir', 'btn-excluir', () =>
        excluirTarefa(tarefa.id),
      );

      card.append(
        titulo,
        intervalo,
        status,
        botaoEditar,
        botaoProcessando,
        botaoConcluida,
        botaoExcluir,
      );

      taskList.appendChild(card);
    });
  } catch (erro) {
    mostrarMensagem('Não foi possível carregar as tarefas.', true);
    console.error(erro);
  }
}

taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const descricao = document.querySelector('#descricao').value.trim();
  const inicio = Number(document.querySelector('#inicio').value);
  const fim = Number(document.querySelector('#fim').value);

  if (!validarTarefa(descricao, inicio, fim)) {
    return;
  }

  try {
    await requisicaoAPI(TASKS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ descricao, inicio, fim }),
    });

    mostrarMensagem('Tarefa cadastrada com sucesso!');
    taskForm.reset();
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem('Não foi possível cadastrar a tarefa.', true);
    console.error(erro);
  }
});

async function atualizarStatusTarefa(id, status) {
  try {
    await requisicaoAPI(`${TASKS_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });

    mostrarMensagem(`Status da tarefa atualizado para ${status}.`);
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem('Erro ao atualizar o status da tarefa.', true);
    console.error(erro);
  }
}

async function excluirTarefa(id) {
  if (!confirm('Deseja realmente excluir esta tarefa?')) {
    return;
  }

  try {
    await requisicaoAPI(`${TASKS_URL}/${id}`, { method: 'DELETE' });
    mostrarMensagem('Tarefa excluída com sucesso!');
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem('Não foi possível excluir a tarefa.', true);
    console.error(erro);
  }
}

function abrirEdicaoTarefa(tarefa) {
  document.querySelector('#edit-task-id').value = tarefa.id;
  document.querySelector('#edit-task-status').value = tarefa.status;
  document.querySelector('#edit-task-descricao').value = tarefa.descricao;
  document.querySelector('#edit-task-inicio').value = tarefa.inicio;
  document.querySelector('#edit-task-fim').value = tarefa.fim;
  editTaskModal.style.display = 'flex';
}

function fecharEdicaoTarefa() {
  editTaskModal.style.display = 'none';
  editTaskForm.reset();
}

editTaskForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const id = document.querySelector('#edit-task-id').value;
  const status = document.querySelector('#edit-task-status').value;
  const descricao = document.querySelector('#edit-task-descricao').value.trim();
  const inicio = Number(document.querySelector('#edit-task-inicio').value);
  const fim = Number(document.querySelector('#edit-task-fim').value);

  if (!validarTarefa(descricao, inicio, fim)) {
    return;
  }

  try {
    await requisicaoAPI(`${TASKS_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        descricao,
        inicio,
        fim,
        status,
        resultado: null,
      }),
    });

    fecharEdicaoTarefa();
    mostrarMensagem('Tarefa atualizada com sucesso!');
    await carregarTarefas();
  } catch (erro) {
    mostrarMensagem('Não foi possível atualizar a tarefa.', true);
    console.error(erro);
  }
});

// ========================================
// MÓDULO 2: PRODUTOS (/products)
// ========================================

function validarProduto(nome, preco, categoria, estoque) {
  if (!nome.trim()) {
    mostrarMensagem('Informe o nome do produto.', true);
    return false;
  }
  if (!Number.isFinite(preco) || preco < 0) {
    mostrarMensagem('Informe um preço válido (>= 0).', true);
    return false;
  }
  if (!categoria.trim()) {
    mostrarMensagem('Informe a categoria do produto.', true);
    return false;
  }
  if (!Number.isFinite(estoque) || estoque < 0) {
    mostrarMensagem('Informe um estoque válido (>= 0).', true);
    return false;
  }
  return true;
}

async function carregarProdutos() {
  try {
    const produtos = await requisicaoAPI(PRODUCTS_URL);
    productList.innerHTML = '';

    if (!produtos || produtos.length === 0) {
      const vazio = document.createElement('p');
      vazio.textContent = 'Nenhum produto cadastrado.';
      productList.appendChild(vazio);
      return;
    }

    produtos.forEach((produto) => {
      const card = document.createElement('div');
      card.className = 'card';

      const titulo = document.createElement('h3');
      titulo.textContent = `#${produto.id} — ${produto.nome}`;

      const preco = document.createElement('p');
      preco.textContent = `Preço: R$ ${Number(produto.preco).toFixed(2)}`;

      const categoria = document.createElement('p');
      categoria.textContent = `Categoria: ${produto.categoria}`;

      const estoque = document.createElement('p');
      estoque.textContent = `Estoque: ${produto.estoque} unidade(s)`;

      const botaoEditar = criarBotao('Editar', 'btn-editar', () =>
        abrirEdicaoProduto(produto),
      );

      const botaoMaisEstoque = criarBotao('+1 Estoque', 'btn-concluida', () =>
        atualizarEstoqueProduto(produto.id, produto.estoque + 1),
      );

      const botaoMenosEstoque = criarBotao(
        '-1 Estoque',
        'btn-processando',
        () => atualizarEstoqueProduto(produto.id, produto.estoque - 1),
        produto.estoque <= 0,
      );

      const botaoExcluir = criarBotao('Excluir', 'btn-excluir', () =>
        excluirProduto(produto.id),
      );

      card.append(
        titulo,
        preco,
        categoria,
        estoque,
        botaoEditar,
        botaoMaisEstoque,
        botaoMenosEstoque,
        botaoExcluir,
      );

      productList.appendChild(card);
    });
  } catch (erro) {
    mostrarMensagem('Não foi possível carregar os produtos.', true);
    console.error(erro);
  }
}

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const nome = document.querySelector('#produto-nome').value.trim();
  const preco = Number(document.querySelector('#produto-preco').value);
  const categoria = document.querySelector('#produto-categoria').value.trim();
  const estoque = Number(document.querySelector('#produto-estoque').value);

  if (!validarProduto(nome, preco, categoria, estoque)) {
    return;
  }

  try {
    await requisicaoAPI(PRODUCTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, preco, categoria, estoque }),
    });

    mostrarMensagem('Produto cadastrado com sucesso!');
    productForm.reset();
    await carregarProdutos();
  } catch (erro) {
    mostrarMensagem('Não foi possível cadastrar o produto.', true);
    console.error(erro);
  }
});

async function atualizarEstoqueProduto(id, novoEstoque) {
  try {
    await requisicaoAPI(`${PRODUCTS_URL}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estoque: Math.max(0, novoEstoque) }),
    });

    mostrarMensagem(`Estoque atualizado para ${Math.max(0, novoEstoque)}.`);
    await carregarProdutos();
  } catch (erro) {
    mostrarMensagem('Erro ao atualizar o estoque do produto.', true);
    console.error(erro);
  }
}

async function excluirProduto(id) {
  if (!confirm('Deseja realmente excluir este produto?')) {
    return;
  }

  try {
    await requisicaoAPI(`${PRODUCTS_URL}/${id}`, { method: 'DELETE' });
    mostrarMensagem('Produto excluído com sucesso!');
    await carregarProdutos();
  } catch (erro) {
    mostrarMensagem('Não foi possível excluir o produto.', true);
    console.error(erro);
  }
}

function abrirEdicaoProduto(produto) {
  document.querySelector('#edit-product-id').value = produto.id;
  document.querySelector('#edit-product-nome').value = produto.nome;
  document.querySelector('#edit-product-preco').value = produto.preco;
  document.querySelector('#edit-product-categoria').value = produto.categoria;
  document.querySelector('#edit-product-estoque').value = produto.estoque;
  editProductModal.style.display = 'flex';
}

function fecharEdicaoProduto() {
  editProductModal.style.display = 'none';
  editProductForm.reset();
}

editProductForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const id = document.querySelector('#edit-product-id').value;
  const nome = document.querySelector('#edit-product-nome').value.trim();
  const preco = Number(document.querySelector('#edit-product-preco').value);
  const categoria = document.querySelector('#edit-product-categoria').value.trim();
  const estoque = Number(document.querySelector('#edit-product-estoque').value);

  if (!validarProduto(nome, preco, categoria, estoque)) {
    return;
  }

  try {
    await requisicaoAPI(`${PRODUCTS_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, preco, categoria, estoque }),
    });

    fecharEdicaoProduto();
    mostrarMensagem('Produto atualizado com sucesso!');
    await carregarProdutos();
  } catch (erro) {
    mostrarMensagem('Não foi possível atualizar o produto.', true);
    console.error(erro);
  }
});

// ========================================
// EVENTOS GERAIS E MODAIS
// ========================================

refreshTasksButton.addEventListener('click', carregarTarefas);
refreshProductsButton.addEventListener('click', carregarProdutos);

cancelEditTaskButton.addEventListener('click', fecharEdicaoTarefa);
cancelEditProductButton.addEventListener('click', fecharEdicaoProduto);

editTaskModal.addEventListener('click', (event) => {
  if (event.target === editTaskModal) {
    fecharEdicaoTarefa();
  }
});

editProductModal.addEventListener('click', (event) => {
  if (event.target === editProductModal) {
    fecharEdicaoProduto();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (editTaskModal.style.display === 'flex') {
      fecharEdicaoTarefa();
    }
    if (editProductModal.style.display === 'flex') {
      fecharEdicaoProduto();
    }
  }
});

// ========================================
// INICIALIZAÇÃO
// ========================================

carregarTarefas();
carregarProdutos();
