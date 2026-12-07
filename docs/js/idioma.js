/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — idiomas. O aplicativo é escrito em português; em inglês ou espanhol, cada texto que aparece na tela é trocado pela tradução
   do dicionário abaixo (linhas "português|inglês|espanhol"). Valores continuam em reais (R$); números e datas seguem o costume do idioma (UI.LOCAL: em inglês, mês/dia/ano). Os Termos têm tradução própria em termos-idioma.js. */
(function () {
  'use strict';
  const OPCOES = [['pt', 'Português (Brasil)', '🇧🇷'], ['en', 'English', '🇺🇸'], ['es', 'Español', '🇪🇸']];
  let atual = 'pt';
  try { atual = localStorage.getItem('prumo_idioma') || 'pt'; } catch { }
  if (!OPCOES.some(o => o[0] === atual)) atual = 'pt';

  const DIC = `
Painel|Dashboard|Panel
Dia a dia|Day to day|Día a día
Movimentações|Transactions|Movimientos
Movimentos|Transactions|Movimientos
Contas e cartões|Accounts and cards|Cuentas y tarjetas
Planejamento|Planning|Planificación
Orçamentos|Budgets|Presupuestos
Metas e investimentos|Goals and investments|Metas e inversiones
Dívidas e patrimônio|Debts and net worth|Deudas y patrimonio
Análises|Analysis|Análisis
Relatórios|Reports|Informes
Simuladores|Simulators|Simuladores
Ajustes|Settings|Ajustes
Categorias e favorecidos|Categories and payees|Categorías y beneficiarios
Importar extrato|Import statement|Importar extracto
Administração|Administration|Administración
Contas|Accounts|Cuentas
Metas|Goals|Metas
Mais|More|Más
Mais opções|More options|Más opciones
Menu|Menu|Menú
Menu principal|Main menu|Menú principal
Meus dados e segurança|My data and security|Mis datos y seguridad
Minha conta|My account|Mi cuenta
Sair|Sign out|Salir
Colocar foto|Add photo|Poner foto
Trocar foto|Change photo|Cambiar foto
Remover foto|Remove photo|Quitar foto
Alterar foto|Change photo|Cambiar foto
Alterar foto do perfil|Change profile photo|Cambiar foto de perfil
Baixar o aplicativo|Download the app|Descargar la aplicación
Baixar app|Get the app|Descargar app
Baixar o Prumo|Download Prumo|Descargar Prumo
Instalar app|Install app|Instalar app
Idioma|Language|Idioma
Sobre o Prumo|About Prumo|Acerca de Prumo
Esconder ou mostrar valores|Hide or show amounts|Ocultar o mostrar valores
Esconder/mostrar valores|Hide/show amounts|Ocultar/mostrar valores
Sincronizado|Synced|Sincronizado
Dados protegidos na nuvem|Data protected in the cloud|Datos protegidos en la nube
Salvo às|Saved at|Guardado a las
Modo demonstração|Demo mode|Modo demostración
Modo demonstração.|Demo mode.|Modo demostración.
Dados só neste navegador|Data only in this browser|Datos solo en este navegador
Sem internet|Offline|Sin internet
Usando a cópia deste aparelho|Using this device's copy|Usando la copia de este dispositivo
Enviando alterações…|Sending changes…|Enviando cambios…
Alterações na fila|Changes queued|Cambios en cola
Nova versão do Prumo disponível|A new version of Prumo is available|Hay una nueva versión de Prumo
A tela será atualizada em|The screen will refresh in|La pantalla se actualizará en
segundos. Termine o que estiver fazendo — o que já foi salvo não se perde.|seconds. Finish what you are doing — anything already saved is kept.|segundos. Termine lo que está haciendo — lo que ya se guardó no se pierde.
Atualizar agora|Update now|Actualizar ahora
Carregando suas finanças…|Loading your finances…|Cargando sus finanzas…
Carregando…|Loading…|Cargando…
Carregando contato…|Loading contact…|Cargando contacto…
Olá|Hello|Hola
Mês atual|Current month|Mes actual
Mês anterior|Previous month|Mes anterior
Próximo mês|Next month|Mes siguiente
Ano anterior|Previous year|Año anterior
Próximo ano|Next year|Año siguiente
Escolher mês e ano|Choose month and year|Elegir mes y año
Ir para o mês atual|Go to current month|Ir al mes actual
Saldo em contas hoje|Account balance today|Saldo en cuentas hoy
Receitas do mês|Income this month|Ingresos del mes
Despesas do mês|Expenses this month|Gastos del mes
Resultado do mês:|Month result:|Resultado del mes:
Resultado do mês|Month result|Resultado del mes
recebido|received|recibido
pago ou no cartão|paid or on card|pagado o en tarjeta
Saúde financeira|Financial health|Salud financiera
nota de 0 a 100|score from 0 to 100|nota de 0 a 100
Muito boa|Very good|Muy buena
Boa|Good|Buena
Regular|Fair|Regular
Atenção|Attention|Atención
Custos fixos × variáveis|Fixed × variable costs|Costos fijos × variables
Custos fixos|Fixed costs|Costos fijos
Custos variáveis|Variable costs|Costos variables
Custos fixos e variáveis separados|Fixed and variable costs separated|Costos fijos y variables separados
detalhar|details|detallar
detalhes|details|detalles
Fixos|Fixed|Fijos
Variáveis|Variable|Variables
Fixo|Fixed|Fijo
Variável|Variable|Variable
fixo|fixed|fijo
variável|variable|variable
das despesas|of expenses|de los gastos
Sem despesas neste mês.|No expenses this month.|Sin gastos este mes.
Receitas × despesas|Income × expenses|Ingresos × gastos
últimos 6 meses|last 6 months|últimos 6 meses
Para onde foi o dinheiro|Where the money went|A dónde fue el dinero
Próximos vencimentos|Upcoming due dates|Próximos vencimientos
ver tudo|see all|ver todo
Rotina do mês|Monthly routine|Rutina del mes
Lançar as receitas do mês|Record this month's income|Registrar los ingresos del mes
Lançar as despesas do mês|Record this month's expenses|Registrar los gastos del mes
Ficar sem contas atrasadas|No overdue bills|Sin cuentas atrasadas
Definir limites (orçamentos)|Set limits (budgets)|Definir límites (presupuestos)
Guardar dinheiro numa meta|Save money toward a goal|Ahorrar dinero en una meta
Tudo com categoria|Everything categorized|Todo con categoría
Cartões de crédito|Credit cards|Tarjetas de crédito
ver metas|see goals|ver metas
Orçamentos do mês|Budgets this month|Presupuestos del mes
Conquistas|Achievements|Logros
Nova conquista|New achievement|Nuevo logro
dias seguidos|days in a row|días seguidos
Dias seguidos registrando|Days in a row recording|Días seguidos registrando
Contas a pagar|Bills to pay|Cuentas por pagar
Contas a receber|Money to receive|Cuentas por cobrar
Contas a pagar ou a receber|Bills to pay or receive|Cuentas por pagar o cobrar
Lista|List|Lista
Calendário|Calendar|Calendario
Forma de ver|View|Vista
Despesas|Expenses|Gastos
Receitas|Income|Ingresos
Despesa|Expense|Gasto
Receita|Income|Ingreso
Pago|Paid|Pagado
Recebido|Received|Recibido
Falta pagar|Left to pay|Falta pagar
Falta receber|Left to receive|Falta cobrar
Atrasadas|Overdue|Atrasadas
Atrasada|Overdue|Atrasada
atrasada|overdue|atrasada
atrasado|overdue|atrasado
pendente|pending|pendiente
Pendentes|Pending|Pendientes
pago|paid|pagado
Pagas|Paid|Pagadas
Recebidas|Received|Recibidas
Todas|All|Todas
Buscar|Search|Buscar
Buscar descrição, categoria, valor…|Search description, category, amount…|Buscar descripción, categoría, valor…
Todas as categorias|All categories|Todas las categorías
Sem categoria|No category|Sin categoría
Todas as contas e cartões|All accounts and cards|Todas las cuentas y tarjetas
Todas as contas|All accounts|Todas las cuentas
Fixos e variáveis|Fixed and variable|Fijos y variables
Só custos fixos|Fixed costs only|Solo costos fijos
Só custos variáveis|Variable costs only|Solo costos variables
A vencer|Upcoming|Por vencer
Vencidas|Overdue|Vencidas
Compras no cartão (entram na fatura)|Card purchases (go on the bill)|Compras con tarjeta (entran en la factura)
todo mês|every month|cada mes
Nova despesa|New expense|Nuevo gasto
Nova receita|New income|Nuevo ingreso
Editar despesa|Edit expense|Editar gasto
Editar receita|Edit income|Editar ingreso
Marcar como pago|Mark as paid|Marcar como pagado
Marcar como recebido|Mark as received|Marcar como recibido
Descrição|Description|Descripción
Valor|Amount|Valor
Valor (R$)|Amount (R$)|Valor (R$)
Data|Date|Fecha
Vencimento|Due date|Vencimiento
Data do pagamento|Payment date|Fecha de pago
Categoria|Category|Categoría
Categorias|Categories|Categorías
Selecione a categoria…|Select a category…|Seleccione la categoría…
Conta ou cartão|Account or card|Cuenta o tarjeta
Favorecido / pagador|Payee / payer|Beneficiario / pagador
Nenhum|None|Ninguno
Repetição|Repeat|Repetición
Acontece uma vez só|Happens only once|Ocurre una sola vez
Todo mês (sem data para acabar)|Every month (no end date)|Cada mes (sin fecha de fin)
Parcelado (divide o valor)|In installments (splits the amount)|En cuotas (divide el valor)
Número de parcelas|Number of installments|Número de cuotas
Encerrar repetição|Stop repeating|Terminar repetición
Observação|Note|Observación
Etiquetas|Tags|Etiquetas
Já foi pago|Already paid|Ya fue pagado
Já foi recebido|Already received|Ya fue recibido
Já foi feita|Already done|Ya fue hecha
Salvar|Save|Guardar
Salvar alterações|Save changes|Guardar cambios
Cancelar|Cancel|Cancelar
Excluir|Delete|Eliminar
Fechar|Close|Cerrar
Confirmar|Confirm|Confirmar
Continuar|Continue|Continuar
Voltar|Back|Volver
Editar|Edit|Editar
Definir|Set|Definir
Adicionar|Add|Agregar
Copiar|Copy|Copiar
Gerar|Generate|Generar
Calcular|Calculate|Calcular
Comparar|Compare|Comparar
Importar|Import|Importar
Feito!|Done!|¡Listo!
Só este|Only this one|Solo este
Este e os próximos|This and the next ones|Este y los siguientes
Nova conta|New account|Nueva cuenta
Novo cartão|New card|Nueva tarjeta
Transferir|Transfer|Transferir
Transferência|Transfer|Transferencia
Mover dinheiro entre suas contas|Move money between your accounts|Mover dinero entre sus cuentas
Cadastre pelo menos duas contas para transferir|Add at least two accounts to transfer|Registre al menos dos cuentas para transferir
Total em contas hoje|Total in accounts today|Total en cuentas hoy
previsto no fim do mês|expected at month end|previsto a fin de mes
previsto|expected|previsto
fim do mês|month end|fin de mes
Nenhuma conta ativa.|No active accounts.|Ninguna cuenta activa.
Contas arquivadas|Archived accounts|Cuentas archivadas
Nenhum cartão cadastrado.|No cards yet.|Ninguna tarjeta registrada.
Cadastre para acompanhar faturas e limite.|Add one to track bills and limit.|Regístrela para seguir facturas y límite.
Fatura atual|Current bill|Factura actual
vence|due|vence
Disponível|Available|Disponible
Fecha dia|Closes on day|Cierra el día
Conta corrente|Checking account|Cuenta corriente
Poupança|Savings|Ahorro
Dinheiro / carteira|Cash / wallet|Efectivo / billetera
Carteira|Wallet|Billetera
Investimento|Investment|Inversión
Outra|Other|Otra
Outro|Other|Otro
Nome da conta|Account name|Nombre de la cuenta
Tipo|Type|Tipo
Banco / instituição|Bank / institution|Banco / institución
Comece a digitar o nome do banco|Start typing the bank name|Empiece a escribir el nombre del banco
Saldo inicial (R$)|Opening balance (R$)|Saldo inicial (R$)
Cor|Color|Color
Ajustar saldo|Adjust balance|Ajustar saldo
Saldo real hoje (R$)|Actual balance today (R$)|Saldo real hoy (R$)
Arquivar|Archive|Archivar
Nome do cartão|Card name|Nombre de la tarjeta
Bandeira|Brand|Marca
Limite (R$)|Limit (R$)|Límite (R$)
Dia do fechamento|Closing day|Día de cierre
Dia do vencimento|Due day|Día de vencimiento
Conta que paga a fatura|Account that pays the bill|Cuenta que paga la factura
Pagar fatura|Pay bill|Pagar factura
Total da fatura|Bill total|Total de la factura
Fatura anterior|Previous bill|Factura anterior
Próxima fatura|Next bill|Próxima factura
Pagar com a conta|Pay with account|Pagar con la cuenta
Limite disponível|Available limit|Límite disponible
Cartão ativo|Active card|Tarjeta activa
Fatura paga!|Bill paid!|¡Factura pagada!
Total orçado|Total budgeted|Total presupuestado
Gasto nas categorias orçadas|Spent in budgeted categories|Gastado en categorías presupuestadas
Ainda pode gastar|You can still spend|Aún puede gastar
Limite mensal por categoria|Monthly limit by category|Límite mensual por categoría
vale para todos os meses|applies to every month|vale para todos los meses
Média 3 meses|3-month average|Promedio 3 meses
Gasto no mês|Spent this month|Gastado en el mes
Limite|Limit|Límite
Uso|Usage|Uso
Limite mensal (R$)|Monthly limit (R$)|Límite mensual (R$)
Remover limite|Remove limit|Quitar límite
Média dos últimos 3 meses:|Last 3 months average:|Promedio de los últimos 3 meses:
Defina limites por categoria|Set limits by category|Defina límites por categoría
Nova meta|New goal|Nueva meta
Nova meta ou investimento|New goal or investment|Nueva meta o inversión
Editar meta|Edit goal|Editar meta
Nome da meta|Goal name|Nombre de la meta
Quanto quer juntar (R$)|How much to save (R$)|Cuánto quiere juntar (R$)
Já tenho guardado (R$)|Already saved (R$)|Ya tengo guardado (R$)
Até quando|By when|Hasta cuándo
Guardar|Save money|Ahorrar
guardar|save|ahorrar
Retirar|Withdraw|Retirar
retirar|withdraw|retirar
guardado|saved|guardado
Meta concluída|Goal reached|Meta cumplida
Concluídas|Completed|Cumplidas
Crie sua primeira meta|Create your first goal|Cree su primera meta
Guardar por mês (R$)|Save per month (R$)|Ahorrar por mes (R$)
Rendimento|Yield|Rendimiento
Rendimento (% ao ano)|Yield (% per year)|Rendimiento (% al año)
Histórico|History|Historial
O que você tem|What you own|Lo que tiene
O que você deve|What you owe|Lo que debe
Patrimônio líquido|Net worth|Patrimonio neto
Renda comprometida|Income committed|Ingreso comprometido
contas + metas + bens|accounts + goals + assets|cuentas + metas + bienes
dívidas + cartões em aberto|debts + open card bills|deudas + tarjetas pendientes
você tem mais do que deve|you own more than you owe|tiene más de lo que debe
você deve mais do que tem|you owe more than you own|debe más de lo que tiene
Dívidas|Debts|Deudas
Dívida|Debt|Deuda
Bens|Assets|Bienes
Bem|Asset|Bien
Nova dívida|New debt|Nueva deuda
Novo bem|New asset|Nuevo bien
Editar dívida|Edit debt|Editar deuda
Editar bem|Edit asset|Editar bien
Nenhuma dívida cadastrada.|No debts registered.|Ninguna deuda registrada.
Nenhum bem cadastrado.|No assets registered.|Ningún bien registrado.
Você tem|You have|Usted tiene
saldo devedor|balance owed|saldo deudor
valor estimado|estimated value|valor estimado
Dívida quitada|Debt paid off|Deuda saldada
Empréstimo pessoal|Personal loan|Préstamo personal
Consignado|Payroll loan|Préstamo con descuento en nómina
Financiamento (casa, carro…)|Financing (house, car…)|Financiamiento (casa, auto…)
Cheque especial|Overdraft|Sobregiro
Cartão (rotativo / parcelamento de fatura)|Card (revolving / bill installments)|Tarjeta (rotativo / cuotas de factura)
Dívida com pessoa|Debt to a person|Deuda con una persona
Imóvel|Real estate|Inmueble
Veículo|Vehicle|Vehículo
Empresa / participação|Business / stake|Empresa / participación
Eletrônicos e equipamentos|Electronics and equipment|Electrónicos y equipos
Outro bem|Other asset|Otro bien
Nome|Name|Nombre
Com quem (banco ou pessoa)|With whom (bank or person)|Con quién (banco o persona)
Quanto falta pagar hoje|Amount still owed today|Cuánto falta pagar hoy
Juros (% ao mês)|Interest (% per month)|Interés (% al mes)
Parcela mensal|Monthly payment|Cuota mensual
Parcela|Installment|Cuota
Quanto vale hoje (R$)|Value today (R$)|Cuánto vale hoy (R$)
Fixos × variáveis|Fixed × variable|Fijos × variables
Fluxo de caixa|Cash flow|Flujo de caja
Patrimônio|Net worth|Patrimonio
Por categoria|By category|Por categoría
Por favorecido|By payee|Por beneficiario
Regra 50-30-20|50-30-20 rule|Regla 50-30-20
Período:|Period:|Período:
Período|Period|Período
Só o mês|This month only|Solo el mes
Últimos 3 meses|Last 3 months|Últimos 3 meses
Últimos 6 meses|Last 6 months|Últimos 6 meses
Últimos 12 meses|Last 12 months|Últimos 12 meses
Ano inteiro|Whole year|Año completo
Evolução mês a mês|Month by month|Evolución mes a mes
Receitas e despesas por mês|Income and expenses by month|Ingresos y gastos por mes
Sobra acumulada no período|Accumulated surplus|Sobrante acumulado
Saldo total em contas no fim de cada mês|Total balance at each month end|Saldo total a fin de cada mes
Sem dados no período.|No data for this period.|Sin datos en el período.
Imprimir|Print|Imprimir
Exportar|Export|Exportar
Média/mês|Average/month|Promedio/mes
Total|Total|Total
Resultado|Result|Resultado
Mês|Month|Mes
Sua divisão|Your split|Su división
Total pago|Total paid|Total pagado
Você paga|You pay|Usted paga
Você investe|You invest|Usted invierte
Despesa média/mês|Average expense/month|Gasto promedio/mes
Ideal (6 meses)|Ideal (6 months)|Ideal (6 meses)
Reserva de emergência|Emergency fund|Fondo de emergencia
Quanto meu dinheiro vai render|How much my money will earn|Cuánto rendirá mi dinero
À vista ou parcelado?|Pay now or in installments?|¿Al contado o en cuotas?
Financiamento / empréstimo|Financing / loan|Financiamiento / préstamo
Ponto de equilíbrio|Break-even point|Punto de equilibrio
Vale mais a pena|Better option|Conviene más
Valor inicial (R$)|Initial amount (R$)|Valor inicial (R$)
Por quantos anos|For how many years|Por cuántos años
Preço à vista (R$)|Cash price (R$)|Precio al contado (R$)
Valor da parcela (R$)|Installment amount (R$)|Valor de la cuota (R$)
Seu dinheiro rende (% ao mês)|Your money earns (% per month)|Su dinero rinde (% al mes)
Valor financiado (R$)|Amount financed (R$)|Valor financiado (R$)
Prazo (meses)|Term (months)|Plazo (meses)
Price (parcelas iguais)|Price (equal payments)|Francés (cuotas iguales)
SAC (parcelas decrescentes)|SAC (decreasing payments)|SAC (cuotas decrecientes)
Favorecidos e pagadores|Payees and payers|Beneficiarios y pagadores
Nova categoria|New category|Nueva categoría
Novo favorecido|New payee|Nuevo beneficiario
Novo cadastro|New entry|Nuevo registro
Categoria ativa|Active category|Categoría activa
Grupo (regra 50-30-20)|Group (50-30-20 rule)|Grupo (regla 50-30-20)
Tipo de custo|Cost type|Tipo de costo
Ícone|Icon|Ícono
Escolher ícone|Choose icon|Elegir ícono
Outro emoji|Other emoji|Otro emoji
Outro emoji:|Other emoji:|Otro emoji:
CPF ou CNPJ|Tax ID (CPF or CNPJ)|CPF o CNPJ
Nome ou razão social|Name or company name|Nombre o razón social
Essencial|Essential|Esencial
Estilo de vida|Lifestyle|Estilo de vida
Futuro|Future|Futuro
Importar extrato do banco|Import bank statement|Importar extracto bancario
Importar selecionados|Import selected|Importar seleccionados
Marcar todos|Select all|Marcar todos
Prévia|Preview|Vista previa
Meus dados|My data|Mis datos
Meu plano|My plan|Mi plan
Preferências|Preferences|Preferencias
Segurança|Security|Seguridad
Privacidade (LGPD)|Privacy (LGPD)|Privacidad (LGPD)
Nome completo|Full name|Nombre completo
CPF (seu login)|CPF (your login)|CPF (su usuario)
O CPF é o seu login de acesso e não pode ser alterado.|Your CPF is your login and cannot be changed.|El CPF es su usuario de acceso y no se puede cambiar.
Nascimento|Date of birth|Nacimiento
E-mail|Email|Correo electrónico
Celular|Mobile phone|Celular
Telefone|Phone|Teléfono
Cliente desde|Customer since|Cliente desde
Plano Prumo|Prumo plan|Plan Prumo
Ativo|Active|Activo
Vencido|Expired|Vencido
Válido até|Valid until|Válido hasta
Tempo restante|Time left|Tiempo restante
dia(s)|day(s)|día(s)
Plano vitalício|Lifetime plan|Plan vitalicio
Cortesia (código de convite)|Courtesy (invite code)|Cortesía (código de invitación)
Liberado pela administração|Granted by the administration|Liberado por la administración
Pagamento por PIX|Paid via PIX|Pago por PIX
Renovação e mudança de plano|Renewal and plan changes|Renovación y cambio de plan
Para renovar, é só pagar|To renew, just pay|Para renovar, solo pague
Para mudar de plano ou combinar um valor|To change plan or agree on a price|Para cambiar de plan o acordar un valor
Renovar agora|Renew now|Renovar ahora
Enviar e-mail|Send email|Enviar correo
Falar com o administrador|Talk to the administrator|Hablar con el administrador
Cobrança em aberto|Open charge|Cobro pendiente
aguardando pagamento|awaiting payment|esperando pago
pagamento informado|payment reported|pago informado
Copiar código PIX|Copy PIX code|Copiar código PIX
Já paguei|I've paid|Ya pagué
Aparência|Appearance|Apariencia
Clara|Light|Clara
Escura|Dark|Oscura
Sistema|System|Sistema
Abrir com os valores escondidos (bom para usar em público)|Open with amounts hidden (good in public)|Abrir con valores ocultos (bueno en público)
Sair sozinho depois de ficar sem usar por|Sign out automatically after being idle for|Salir solo después de estar sin usar por
nunca|never|nunca
Trocar senha|Change password|Cambiar contraseña
Senha atual|Current password|Contraseña actual
Nova senha|New password|Nueva contraseña
Repita a nova senha|Repeat new password|Repita la nueva contraseña
Senha alterada!|Password changed!|¡Contraseña cambiada!
Verificação em duas etapas|Two-step verification|Verificación en dos pasos
Ligar verificação em duas etapas|Turn on two-step verification|Activar verificación en dos pasos
Ligada|On|Activada
Desligar|Turn off|Desactivar
Código de recuperação|Recovery code|Código de recuperación
Gerar novo código|Generate new code|Generar nuevo código
Histórico de atividades|Activity history|Historial de actividades
Seus direitos|Your rights|Sus derechos
Excluir minha conta|Delete my account|Eliminar mi cuenta
Baixar meus dados|Download my data|Descargar mis datos
Termos de uso e privacidade|Terms of use and privacy|Términos de uso y privacidad
Termos de Uso, Licença e Privacidade|Terms of Use, License and Privacy|Términos de Uso, Licencia y Privacidad
Entrar|Sign in|Entrar
Começar|Get started|Comenzar
Criar conta|Create account|Crear cuenta
Criar minha conta|Create my account|Crear mi cuenta
Esqueci minha senha|I forgot my password|Olvidé mi contraseña
Senha|Password|Contraseña
Mostrar senha|Show password|Mostrar contraseña
Crie uma senha|Create a password|Cree una contraseña
Repita a senha|Repeat password|Repita la contraseña
Confirme sua senha|Confirm your password|Confirme su contraseña
Use seu CPF e sua senha.|Use your CPF and password.|Use su CPF y su contraseña.
Já tenho conta — entrar|I have an account — sign in|Ya tengo cuenta — entrar
Voltar para entrar|Back to sign in|Volver a entrar
Tenho um código|I have a code|Tengo un código
Tenho um código de acesso|I have an access code|Tengo un código de acceso
Código de convite|Invite code|Código de invitación
Quero organizar minhas finanças|I want to organize my finances|Quiero organizar mis finanzas
Seu dinheiro,|Your money,|Su dinero,
no prumo.|on track.|en orden.
Instale no computador ou no celular|Install on computer or phone|Instale en la computadora o el celular
Sem anúncios|No ads|Sin anuncios
Seus dados não são vendidos|Your data is never sold|Sus datos no se venden
Funciona no celular|Works on your phone|Funciona en el celular
Perguntas frequentes|Frequently asked questions|Preguntas frecuentes
Recursos|Features|Recursos
Como funciona|How it works|Cómo funciona
Segurança em primeiro lugar|Security first|La seguridad primero
Leva 1 minuto. Todos os dados são conferidos.|Takes 1 minute. All data is verified.|Toma 1 minuto. Todos los datos se verifican.
Li e aceito os|I have read and accept the|Leí y acepto los
Usuários|Users|Usuarios
Resumo|Summary|Resumen
Pagamentos|Payments|Pagos
Códigos grátis|Free codes|Códigos gratis
Preço e PIX|Price and PIX|Precio y PIX
Gerenciar|Manage|Gestionar
Situação|Status|Situación
Assinaturas|Subscriptions|Suscripciones
Compras|Shopping|Compras
Contas da casa|Household bills|Cuentas de la casa
Cuidados pessoais|Personal care|Cuidado personal
Dívidas e juros|Debts and interest|Deudas e intereses
Educação|Education|Educación
Lazer|Leisure|Ocio
Mercado|Groceries|Supermercado
Moradia|Housing|Vivienda
Outras despesas|Other expenses|Otros gastos
Outras receitas|Other income|Otros ingresos
Renda extra|Extra income|Ingreso extra
Rendimentos|Investment income|Rendimientos
Restaurantes|Restaurants|Restaurantes
Salário|Salary|Salario
Saúde|Health|Salud
Transporte|Transportation|Transporte
Algo deu errado nesta tela.|Something went wrong on this screen.|Algo salió mal en esta pantalla.
Sem planilha, sem susto.|No spreadsheets, no surprises.|Sin planillas, sin sustos.
Suas finanças no prumo.|Your finances on track.|Sus finanzas en orden.
Para quem?|For whom?|¿Para quién?
Vai para a conta|Goes to account|Va a la cuenta
Para qual conta|To which account|A qué cuenta
O que você quer cadastrar?|What do you want to add?|¿Qué desea registrar?
Escolha o idioma do aplicativo|Choose the app language|Elija el idioma de la aplicación
Versão|Version|Versión
Desenvolvido por|Developed by|Desarrollado por
Proprietária|Owner|Propietaria
Contato|Contact|Contacto
Ler os termos completos|Read the full terms|Leer los términos completos
obrigatório|required|obligatorio
(opcional)|(optional)|(opcional)
Campo obrigatório.|Required field.|Campo obligatorio.
Suas finanças|Your finances|Sus finanzas
no prumo|on track|en orden
de qualquer lugar|from anywhere|desde cualquier lugar
Conexão protegida · senha criptografada · LGPD|Secure connection · encrypted password · LGPD|Conexión protegida · contraseña cifrada · LGPD
Instala em um toque|Installs in one tap|Se instala con un toque
Os dados ficam só neste navegador. Para testar sem pagar, use o código|Data stays only in this browser. To try it for free, use the code|Los datos quedan solo en este navegador. Para probar sin pagar, use el código
Igual ao aparelho|Same as device|Igual que el dispositivo
Preferências salvas.|Preferences saved.|Preferencias guardadas.
Quanto sobra da renda|How much income is left|Cuánto sobra del ingreso
Contas em dia|Bills up to date|Cuentas al día
Orçamentos respeitados|Budgets respected|Presupuestos respetados
Uso do limite do cartão|Card limit usage|Uso del límite de la tarjeta
Fatura em dia|Card bill up to date|Factura al día
Peso dos custos fixos|Weight of fixed costs|Peso de los costos fijos
Reserva para emergências|Emergency fund|Fondo de emergencia
Dicas para você|Tips for you|Consejos para usted
Ótimo! Você está guardando|Great! You are saving|¡Excelente! Está ahorrando
do que ganha neste mês.|of what you earn this month.|de lo que gana este mes.
Gastos com|Spending on|Gastos en
estão|are|están
acima da sua média dos últimos 3 meses.|above your last 3 months average.|por encima de su promedio de los últimos 3 meses.
Sua reserva de emergência cobre|Your emergency fund covers|Su fondo de emergencia cubre
de despesas. O recomendado são 6 meses (|of expenses. The recommended amount is 6 months (|de gastos. Lo recomendado son 6 meses (
Os variáveis são onde dá para economizar mais rápido. Os maiores:|Variable costs are where you can save fastest. The largest:|Los variables son donde se puede ahorrar más rápido. Los mayores:
no cartão|on card|en la tarjeta
Guardado em metas e investimentos|Saved in goals and investments|Guardado en metas e inversiones
É seu: é um bem (ativo), só está separado|It is yours: an asset, just set aside|Es suyo: es un bien (activo), solo está separado
Disponível nas contas|Available in accounts|Disponible en las cuentas
Saldo para o dia a dia|Balance for day-to-day|Saldo para el día a día
Guardar não diminui o patrimônio|Saving does not reduce your net worth|Ahorrar no reduce el patrimonio
Casa, carro, moto, equipamentos… entram no seu patrimônio.|House, car, motorbike, equipment… count toward your net worth.|Casa, auto, moto, equipos… entran en su patrimonio.
Cadastre empréstimos e financiamentos para ver quando ficam quitados.|Add loans and financing to see when they will be paid off.|Registre préstamos y financiamientos para ver cuándo quedan saldados.
A numeração mostra a ordem sugerida para quitar: primeiro a de juros mais altos (método “avalanche”), que economiza mais dinheiro.|The numbers show the suggested payoff order: highest interest first (the “avalanche” method), which saves the most money.|La numeración muestra el orden sugerido para saldar: primero la de interés más alto (método “avalancha”), que ahorra más dinero.
Guardar por mês|Save per month|Ahorrar por mes
Preço à vista|Cash price|Precio al contado
Valor da parcela|Installment amount|Valor de la cuota
Baseado na média das suas despesas dos últimos 3 meses.|Based on your average expenses over the last 3 months.|Basado en el promedio de sus gastos de los últimos 3 meses.
Conta só o saldo de contas do tipo Poupança e Investimento.|Counts only Savings and Investment accounts.|Cuenta solo el saldo de cuentas de tipo Ahorro e Inversión.
Estilo de vida (30%)|Lifestyle (30%)|Estilo de vida (30%)
Essencial (50%)|Essential (50%)|Esencial (50%)
Futuro (20%)|Future (20%)|Futuro (20%)
Arquivo (.ofx ou .csv, até 5 MB)|File (.ofx or .csv, up to 5 MB)|Archivo (.ofx o .csv, hasta 5 MB)
Lançamentos já importados antes são reconhecidos e ignorados.|Entries imported before are recognized and skipped.|Los movimientos ya importados se reconocen y se ignoran.
só no seu aparelho|only on your device|solo en su dispositivo
Faça o primeiro lançamento.|Record your first entry.|Haga el primer registro.
Chegue a 50 lançamentos.|Reach 50 entries.|Llegue a 50 registros.
Guarde 20% da renda num mês.|Save 20% of your income in a month.|Ahorre el 20% del ingreso en un mes.
Tenha 6 meses de despesas guardados.|Have 6 months of expenses saved.|Tenga 6 meses de gastos ahorrados.
Defina um orçamento.|Set a budget.|Defina un presupuesto.
Fique sem contas atrasadas, com 5 pagas.|Have no overdue bills, with 5 paid.|Quede sin cuentas atrasadas, con 5 pagadas.
Importe um extrato do banco.|Import a bank statement.|Importe un extracto bancario.
Mantenha os fixos abaixo de 50% da renda no mês.|Keep fixed costs below 50% of monthly income.|Mantenga los fijos por debajo del 50% del ingreso del mes.
Gráfico de barras|Bar chart|Gráfico de barras
Gráfico de rosca|Donut chart|Gráfico de anillo
Gráfico de linha|Line chart|Gráfico de línea
Modo demonstração — Dados só neste navegador|Demo mode — Data only in this browser|Modo demostración — Datos solo en este navegador
Combustível|Fuel|Combustible
Energia elétrica|Electricity|Electricidad
Aluguel|Rent|Alquiler
Internet|Internet|Internet
Faculdade|College|Universidad
Streaming|Streaming|Streaming
Plano de saúde|Health insurance|Seguro de salud
Projeto freelance|Freelance project|Proyecto freelance
Viagem de férias|Vacation trip|Viaje de vacaciones
Trocar de carro|New car|Cambiar de auto
Reserva de emergência|Emergency fund|Fondo de emergencia
Aplicativo de transporte|Ride-hailing|Aplicación de transporte
, o dinheiro sai do saldo da conta e vai para a reserva da meta — não é despesa. Ao|, the money leaves the account balance and goes to the goal's reserve — it is not an expense. When you|, el dinero sale del saldo de la cuenta y va a la reserva de la meta — no es un gasto. Al
, o dinheiro sai do saldo da conta e vai para a reserva da meta — não é despesa.|, the money leaves the account balance and goes to the goal's reserve — it is not an expense.|, el dinero sale del saldo de la cuenta y va a la reserva de la meta — no es un gasto.
, ele volta para a conta. Rendimentos entram sem sair de nenhuma conta.|, it goes back to the account. Earnings come in without leaving any account.|, vuelve a la cuenta. Los rendimientos entran sin salir de ninguna cuenta.
Ex.: CDI/Selic perto de 10% a.a.; poupança ~6% a.a.|E.g.: CDI/Selic near 10% p.a.; savings ~6% p.a.|Ej.: CDI/Selic cerca de 10% anual; ahorro ~6% anual
Baixe o extrato no site ou aplicativo do seu banco no formato|Download the statement from your bank's website or app in|Descargue el extracto en el sitio o la aplicación de su banco en formato
(também chamado “Money” ou “Quicken”) ou|(also called “Money” or “Quicken”) or|(también llamado “Money” o “Quicken”) o
e escolha o arquivo aqui. O arquivo é lido|format and choose the file here. The file is read|y elija el archivo aquí. El archivo se lee
; nada é enviado antes de você confirmar.|; nothing is sent before you confirm.|; nada se envía antes de que usted confirme.
O Prumo precisa do JavaScript ligado no navegador.|Prumo needs JavaScript turned on in the browser.|Prumo necesita JavaScript activado en el navegador.
Excelente|Excellent|Excelente
As senhas não são iguais.|Passwords do not match.|Las contraseñas no coinciden.
Bem excluído.|Asset deleted.|Bien eliminado.
Bem salvo.|Asset saved.|Bien guardado.
CPF inválido. Confira os números.|Invalid CPF. Check the numbers.|CPF inválido. Revise los números.
CPF inválido.|Invalid CPF.|CPF inválido.
Cadastre suas contas e lançamentos para receber dicas personalizadas.|Add your accounts and entries to get personalized tips.|Registre sus cuentas y movimientos para recibir consejos personalizados.
Cartão de crédito|Credit card|Tarjeta de crédito
Cartão excluído.|Card deleted.|Tarjeta eliminada.
Cartão salvo.|Card saved.|Tarjeta guardada.
Categoria excluída.|Category deleted.|Categoría eliminada.
Categoria salva.|Category saved.|Categoría guardada.
Celular inválido. Use DDD + 9 dígitos.|Invalid phone. Use area code + 9 digits.|Celular inválido. Use código de área + 9 dígitos.
Celular inválido.|Invalid phone.|Celular inválido.
Conta excluída.|Account deleted.|Cuenta eliminada.
Conta salva.|Account saved.|Cuenta guardada.
Conta salário|Salary account|Cuenta sueldo
Data / previsão|Date / expected|Fecha / previsión
Data / vencimento|Date / due|Fecha / vencimiento
Data inválida.|Invalid date.|Fecha inválida.
Dívida excluída.|Debt deleted.|Deuda eliminada.
Dívida salva.|Debt saved.|Deuda guardada.
E-mail inválido.|Invalid email.|Correo inválido.
Escolha primeiro a conta.|Choose the account first.|Elija primero la cuenta.
Escolha uma conta diferente da de origem.|Choose an account different from the source.|Elija una cuenta distinta de la de origen.
Favorecido salvo.|Payee saved.|Beneficiario guardado.
Informe a descrição.|Enter a description.|Ingrese la descripción.
Informe nome e sobrenome, sem números ou símbolos.|Enter first and last name, without numbers or symbols.|Ingrese nombre y apellido, sin números ni símbolos.
Informe o nome.|Enter the name.|Ingrese el nombre.
Meta excluída.|Goal deleted.|Meta eliminada.
Meta salva.|Goal saved.|Meta guardada.
Nome muito curto.|Name too short.|Nombre demasiado corto.
Selecione a conta…|Select the account…|Seleccione la cuenta…
Selecione o grupo…|Select the group…|Seleccione el grupo…
Selecione…|Select…|Seleccione…
Valor alto demais.|Amount too high.|Valor demasiado alto.
Valor guardado! 💪|Amount saved! 💪|¡Valor guardado! 💪
Valor inválido. Ex.: 1.250,00|Invalid amount. E.g.: 1.250,00|Valor inválido. Ej.: 1.250,00
Valor inválido.|Invalid amount.|Valor inválido.
Valor maior que o guardado na meta.|Amount greater than what is saved in the goal.|Valor mayor que lo guardado en la meta.
Valor pequeno demais para tantas parcelas.|Amount too small for so many installments.|Valor demasiado pequeño para tantas cuotas.
Foto atualizada!|Photo updated!|¡Foto actualizada!
Código PIX copiado! Cole no aplicativo do seu banco.|PIX code copied! Paste it in your bank app.|¡Código PIX copiado! Péguelo en la aplicación de su banco.
Obrigado! Vamos conferir seu pagamento.|Thank you! We will check your payment.|¡Gracias! Vamos a verificar su pago.
Senha alterada!|Password changed!|¡Contraseña cambiada!
Prumo instalado! O ícone já está na sua tela inicial.|Prumo installed! The icon is now on your home screen.|¡Prumo instalado! El ícono ya está en su pantalla de inicio.
O Prumo já está instalado neste aparelho.|Prumo is already installed on this device.|Prumo ya está instalado en este dispositivo.
Preparando a instalação…|Preparing installation…|Preparando la instalación…
Nenhum lançamento selecionado.|No entries selected.|Ningún movimiento seleccionado.
Acesso liberado! Bem-vindo ao Prumo.|Access granted! Welcome to Prumo.|¡Acceso liberado! Bienvenido a Prumo.
Tem certeza?|Are you sure?|¿Está seguro?
Saída de dinheiro|Money out|Salida de dinero
Entrada de dinheiro|Money in|Entrada de dinero
Conta, compra, boleto ou pagamento|Bill, purchase, invoice or payment|Cuenta, compra, boleta o pago
Salário, venda, PIX recebido ou rendimento|Salary, sale, PIX received or earnings|Salario, venta, PIX recibido o rendimiento
Pago com|Paid with|Pagado con
Entra na conta|Goes into account|Entra en la cuenta
Para quem pagou|Paid to|A quién pagó
Quem pagou|Paid by|Quién pagó
Já paguei|I've paid|Ya pagué
Já recebi|I've received it|Ya lo recibí
Salvar despesa|Save expense|Guardar gasto
Salvar receita|Save income|Guardar ingreso
Mais detalhes (favorecido, etiquetas, observação)|More details (payee, tags, note)|Más detalles (beneficiario, etiquetas, nota)
Separe por vírgula. Ex.: viagem, trabalho|Separate with commas. E.g.: travel, work|Separe con comas. Ej.: viaje, trabajo
Ex.: Supermercado|E.g.: Supermarket|Ej.: Supermercado
Ex.: Salário|E.g.: Salary|Ej.: Salario
Parcelado no cartão|Card installments|En cuotas con tarjeta
Cadastre uma conta primeiro|Add an account first|Registre una cuenta primero
Demonstração|Demo|Demostración
Administrador|Administrator|Administrador
Sim|Yes|Sí
Não|No|No
Os avisos estão bloqueados no navegador: libere no cadeado ao lado do endereço.|Notifications are blocked in the browser: allow them in the padlock next to the address.|Los avisos están bloqueados en el navegador: permítalos en el candado junto a la dirección.
Desligar lembretes|Turn off reminders|Desactivar recordatorios
Enviar um aviso de teste|Send a test notification|Enviar un aviso de prueba
Digite seu PIN para continuar|Enter your PIN to continue|Ingrese su PIN para continuar
Desbloquear|Unlock|Desbloquear
Esqueci o PIN — entrar com a senha|Forgot my PIN — sign in with password|Olvidé el PIN — entrar con la contraseña
neste aparelho|on this device|en este dispositivo
Ligado|On|Activado
Desligado|Off|Desactivado
Parar de usar a digital|Stop using fingerprint|Dejar de usar la huella
Trocar PIN|Change PIN|Cambiar PIN
Desligar bloqueio|Turn off lock|Desactivar bloqueo
Escolha de 4 a 6 números. Não use a data de nascimento nem números em sequência.|Choose 4 to 6 digits. Don't use your birth date or sequential numbers.|Elija de 4 a 6 números. No use la fecha de nacimiento ni números en secuencia.
Salvar PIN|Save PIN|Guardar PIN
🚀 Primeiros passos|🚀 First steps|🚀 Primeros pasos
A conta da família funciona quando o aplicativo está ligado ao banco de dados na nuvem.|The family account works when the app is connected to the cloud database.|La cuenta familiar funciona cuando la aplicación está conectada a la base de datos en la nube.
Recurso ainda não disponível. Tente mais tarde.|Feature not available yet. Try again later.|Función aún no disponible. Intente más tarde.
Gere um convite|Create an invitation|Genere una invitación
Toque em “Convidar alguém” e envie o código para a pessoa (vale por 48 horas).|Tap “Invite someone” and send the code to the person (valid for 48 hours).|Toque en “Invitar a alguien” y envíe el código a la persona (vale 48 horas).
A pessoa entra com o código|The person joins with the code|La persona entra con el código
Ela abre o Prumo dela, vai em Minha conta → Meus dados e segurança → Família e digita o código.|They open their Prumo, go to My account → My data and security → Family and type the code.|Abre su Prumo, va a Mi cuenta → Mis datos y seguridad → Familia e ingresa el código.
Vocês usam as mesmas finanças|You share the same finances|Comparten las mismas finanzas
Contas, cartões, lançamentos, metas e orçamentos ficam iguais para todos. Cada um continua com seu login, senha e plano de acesso usa o seu.|Accounts, cards, entries, goals and budgets are the same for everyone. Each person keeps their own login and password; access uses your plan.|Cuentas, tarjetas, movimientos, metas y presupuestos son iguales para todos. Cada uno mantiene su usuario y contraseña; el acceso usa su plan.
👨‍👩‍👧 Você está na família de|👨‍👩‍👧 You are in the family of|👨‍👩‍👧 Usted está en la familia de
Você vê e lança nas finanças da família. As suas finanças de antes continuam guardadas e voltam se você sair.|You see and record the family's finances. Your previous finances stay saved and come back if you leave.|Usted ve y registra las finanzas de la familia. Sus finanzas anteriores quedan guardadas y vuelven si sale.
Sair da família|Leave family|Salir de la familia
👨‍👩‍👧 Conta da família|👨‍👩‍👧 Family account|👨‍👩‍👧 Cuenta familiar
Divida as finanças da casa com quem mora com você (até 4 pessoas). Todos lançam e veem as mesmas contas, cada um com o próprio login.|Share household finances with the people you live with (up to 4 people). Everyone records and sees the same accounts, each with their own login.|Comparta las finanzas de la casa con quien vive con usted (hasta 4 personas). Todos registran y ven las mismas cuentas, cada uno con su propio usuario.
Remover|Remove|Quitar
Recebeu um convite?|Got an invitation?|¿Recibió una invitación?
Ao entrar, você passa a usar as finanças de quem convidou. As suas ficam guardadas e voltam se você sair.|When you join, you start using the finances of whoever invited you. Yours stay saved and come back if you leave.|Al entrar, pasa a usar las finanzas de quien le invitó. Las suyas quedan guardadas y vuelven si sale.
Entrar na família|Join family|Entrar a la familia
Código do convite (vale 48 horas)|Invitation code (valid 48 hours)|Código de invitación (vale 48 horas)
Convidar alguém|Invite someone|Invitar a alguien
Família|Family|Familia
💬 Enviar pelo WhatsApp|💬 Send via WhatsApp|💬 Enviar por WhatsApp
Gerando o PIX…|Generating PIX…|Generando el PIX…
Pague pelo aplicativo do seu banco.|Pay using your bank's app.|Pague con la aplicación de su banco.
A liberação é automática|Access is released automatically|La liberación es automática
Aguardando o pagamento…|Waiting for payment…|Esperando el pago…
venceu|overdue|vencida
💰 Conta a receber|💰 Amount to receive|💰 Cuenta por cobrar
🔔 Conta a pagar|🔔 Bill to pay|🔔 Cuenta por pagar
Este aparelho ou navegador não permite avisos. No iPhone, instale o Prumo na tela inicial (Safari → Compartilhar → Adicionar à Tela de Início).|This device or browser doesn't allow notifications. On iPhone, install Prumo on the home screen (Safari → Share → Add to Home Screen).|Este dispositivo o navegador no permite avisos. En iPhone, instale Prumo en la pantalla de inicio (Safari → Compartir → Agregar a inicio).
Os avisos estão bloqueados neste aparelho. Libere em: cadeado ao lado do endereço → Notificações → Permitir.|Notifications are blocked on this device. Allow them in: padlock next to the address → Notifications → Allow.|Los avisos están bloqueados en este dispositivo. Permítalos en: candado junto a la dirección → Notificaciones → Permitir.
Pronto! Você vai receber aqui os avisos das contas a vencer.|Done! You'll get reminders of upcoming bills here.|¡Listo! Recibirá aquí los avisos de las cuentas por vencer.
Avisar com antecedência de|Remind me in advance by|Avisar con anticipación de
No dia do vencimento|On the due date|El día del vencimiento
1 dia antes|1 day before|1 día antes
2 dias antes|2 days before|2 días antes
3 dias antes|3 days before|3 días antes
5 dias antes|5 days before|5 días antes
Lembretes ligados neste aparelho.|Reminders turned on for this device.|Recordatorios activados en este dispositivo.
Lembretes desligados.|Reminders turned off.|Recordatorios desactivados.
Assim chegam os seus lembretes de contas. 👍|This is how your bill reminders will arrive. 👍|Así llegarán sus recordatorios de cuentas. 👍
🔔 Lembretes de contas|🔔 Bill reminders|🔔 Recordatorios de cuentas
Ligar lembretes|Turn on reminders|Activar recordatorios
Aplicativo bloqueado|App locked|Aplicación bloqueada
Não foi possível usar a digital agora. Digite o PIN.|Couldn't use fingerprint now. Enter your PIN.|No fue posible usar la huella ahora. Ingrese el PIN.
ou a sua digital/rosto|or your fingerprint/face|o su huella/rostro
O Prumo deixa de pedir PIN neste aparelho. Continuar?|Prumo will stop asking for a PIN on this device. Continue?|Prumo dejará de pedir PIN en este dispositivo. ¿Continuar?
Bloqueio desligado.|Lock turned off.|Bloqueo desactivado.
Digital/rosto cadastrada neste aparelho.|Fingerprint/face registered on this device.|Huella/rostro registrado en este dispositivo.
Não foi possível cadastrar a digital agora.|Couldn't register fingerprint now.|No fue posible registrar la huella ahora.
PIN de bloqueio|Lock PIN|PIN de bloqueo
Repita o PIN|Repeat the PIN|Repita el PIN
Os PINs não são iguais.|The PINs don't match.|Los PIN no coinciden.
Bloqueio por PIN ligado neste aparelho|PIN lock on for this device|Bloqueo por PIN activado en este dispositivo
PIN salvo. O Prumo vai pedir o PIN ao abrir.|PIN saved. Prumo will ask for it when opening.|PIN guardado. Prumo pedirá el PIN al abrir.
🔒 Bloqueio do aplicativo|🔒 App lock|🔒 Bloqueo de la aplicación
Ligar bloqueio por PIN|Turn on PIN lock|Activar bloqueo por PIN
Usar a digital ou o rosto|Use fingerprint or face|Usar huella o rostro
PIN errado.|Wrong PIN.|PIN incorrecto.
Cadastre sua conta do banco e o saldo de hoje|Add your bank account and today's balance|Registre su cuenta bancaria y el saldo de hoy
Lance sua renda (salário ou outra entrada)|Record your income (salary or other)|Registre sus ingresos (salario u otro)
Lance as contas do mês (aluguel, luz, internet…)|Record this month's bills (rent, power, internet…)|Registre las cuentas del mes (alquiler, luz, internet…)
Defina um limite de gasto (orçamento)|Set a spending limit (budget)|Defina un límite de gasto (presupuesto)
Crie uma meta (reserva de emergência, viagem…)|Create a goal (emergency fund, trip…)|Cree una meta (fondo de emergencia, viaje…)
Ligue os lembretes de contas a vencer|Turn on reminders for upcoming bills|Active los recordatorios de cuentas por vencer
⚠️ Orçamento estourado|⚠️ Budget exceeded|⚠️ Presupuesto superado
Você deixa de ver as finanças da família e volta para as suas. Continuar?|You'll stop seeing the family's finances and go back to yours. Continue?|Dejará de ver las finanzas de la familia y volverá a las suyas. ¿Continuar?
Você saiu da família.|You left the family.|Salió de la familia.
Mensagem copiada.|Message copied.|Mensaje copiado.
Remover da família|Remove from family|Quitar de la familia
Essa pessoa deixa de ver as finanças da família. Continuar?|This person will stop seeing the family's finances. Continue?|Esta persona dejará de ver las finanzas de la familia. ¿Continuar?
Pessoa removida.|Person removed.|Persona quitada.
Você vai passar a ver e lançar nas finanças de quem convidou. Continuar?|You'll start seeing and recording the finances of whoever invited you. Continue?|Pasará a ver y registrar las finanzas de quien le invitó. ¿Continuar?
Não foi possível gerar o PIX agora.|Couldn't generate the PIX now.|No fue posible generar el PIX ahora.
🔎 Em outros meses|🔎 In other months|🔎 En otros meses
Mostrando os 80 mais recentes. Refine a busca para ver outros.|Showing the 80 most recent. Refine the search to see others.|Mostrando los 80 más recientes. Refine la búsqueda para ver otros.
✂️ Dividir em várias categorias|✂️ Split across categories|✂️ Dividir en varias categorías
Parte de uma compra dividida em|Part of a purchase split into|Parte de una compra dividida en
Divida o valor total entre as categorias|Split the total amount among the categories|Divida el valor total entre las categorías
Informe primeiro o valor total lá em cima.|Enter the total amount at the top first.|Ingrese primero el valor total arriba.
✅ Valor todo distribuído.|✅ Full amount distributed.|✅ Valor total distribuido.
✕ Cancelar a divisão|✕ Cancel split|✕ Cancelar la división
+ Outra parte|+ Another part|+ Otra parte
Escolha a categoria e o valor de cada parte (ou tire a parte vazia).|Choose the category and amount of each part (or remove the empty part).|Elija la categoría y el valor de cada parte (o quite la parte vacía).
Este lançamento é uma parte de uma compra dividida em categorias. O que deseja excluir?|This entry is part of a purchase split into categories. What do you want to delete?|Este movimiento es parte de una compra dividida en categorías. ¿Qué desea eliminar?
Só esta parte|Only this part|Solo esta parte
A compra inteira|The whole purchase|La compra entera
Conferir|Check|Verificar
Saldo no Prumo hoje|Balance in Prumo today|Saldo en Prumo hoy
Abra o aplicativo do banco e digite abaixo o saldo que aparece lá. Se for diferente, o Prumo mostra a diferença e lança um ajuste para os dois ficarem iguais.|Open your bank's app and type the balance shown there. If it differs, Prumo shows the difference and records an adjustment so both match.|Abra la aplicación del banco e ingrese abajo el saldo que aparece allí. Si es diferente, Prumo muestra la diferencia y registra un ajuste para que ambos coincidan.
Antes, confira: há|First, check: there are|Antes, verifique: hay
Conferir e ajustar|Check and adjust|Verificar y ajustar
Saldo no banco hoje (R$)|Bank balance today (R$)|Saldo en el banco hoy (R$)
Para saldo negativo, comece com o sinal “-”.|For a negative balance, start with the “-” sign.|Para saldo negativo, comience con el signo “-”.
✅ Os saldos batem.|✅ The balances match.|✅ Los saldos coinciden.
Tudo certo: o saldo do Prumo bate com o do banco. ✅|All good: Prumo's balance matches the bank. ✅|Todo bien: el saldo de Prumo coincide con el del banco. ✅
Saldo ajustado.|Balance adjusted.|Saldo ajustado.
Diferença|Difference|Diferencia
Em aberto|Open|Pendiente
Próximas faturas (compras parceladas já lançadas)|Upcoming statements (installments already recorded)|Próximas facturas (compras en cuotas ya registradas)
Fatura com vencimento em|Statement due on|Factura con vencimiento el
O pagamento sai da conta escolhida e as compras ficam marcadas como pagas.|The payment comes out of the chosen account and the purchases are marked as paid.|El pago sale de la cuenta elegida y las compras quedan marcadas como pagadas.
Confirmar pagamento|Confirm payment|Confirmar pago
que faltam vão para a|remaining go to the|que faltan pasan a la
próxima fatura|next statement|próxima factura
Valor pago (R$)|Amount paid (R$)|Valor pagado (R$)
Pagou só uma parte? Digite o valor pago.|Paid only part of it? Type the amount paid.|¿Pagó solo una parte? Ingrese el valor pagado.
Pagamento da fatura|Statement payment|Pago de la factura
(parcial)|(partial)|(parcial)
Valor que ficou da fatura anterior (não é compra nova: não entra nos gastos do mês).|Amount carried over from the previous statement (not a new purchase: not counted in this month's spending).|Valor que quedó de la factura anterior (no es compra nueva: no entra en los gastos del mes).
Pagamento parcial registrado. O restante foi para a próxima fatura.|Partial payment recorded. The rest moved to the next statement.|Pago parcial registrado. El resto pasó a la próxima factura.
Guardado nesta meta hoje (no Prumo)|Saved in this goal today (in Prumo)|Guardado en esta meta hoy (en Prumo)
Informar o saldo de hoje|Enter today's balance|Ingresar el saldo de hoy
Informar quanto rendeu|Enter how much it earned|Ingresar cuánto rindió
Registrar rendimento|Record return|Registrar rendimiento
📈 Rendeu|📈 Earned|📈 Rindió
Rendimento —|Return —|Rendimiento —
Quanto vale o investimento hoje (R$)|Investment value today (R$)|Cuánto vale la inversión hoy (R$)
Quanto rendeu (R$)|How much it earned (R$)|Cuánto rindió (R$)
Informe o valor de hoje ou quanto rendeu.|Enter today's value or how much it earned.|Ingrese el valor de hoy o cuánto rindió.
Rendimento registrado! 📈|Return recorded! 📈|¡Rendimiento registrado! 📈
Desvalorização registrada.|Loss recorded.|Desvalorización registrada.
📈 Rendimento|📈 Return|📈 Rendimiento
📉 Desvalorização|📉 Loss|📉 Desvalorización
Rendimentos|Returns|Rendimientos
Imposto de Renda|Income Tax|Impuesto sobre la Renta
Resumo do|Summary for|Resumen de
Na declaração, imóveis e veículos entram pelo|In the tax return, property and vehicles are declared at|En la declaración, inmuebles y vehículos se declaran por el
valor de compra|purchase price|valor de compra
(não pelo valor de mercado).|(not market value).|(no por el valor de mercado).
A Receita pede o|The tax authority asks for the|Hacienda pide el
CPF ou CNPJ de quem recebeu|tax ID of whoever received it|CPF o CNPJ de quien recibió
Previdência privada|Private pension|Previsión privada
Pensão alimentícia|Alimony|Pensión alimenticia
Participação em empresa|Company stake|Participación en empresa
Total no ano|Year total|Total del año
Nenhuma receita lançada no ano.|No income recorded this year.|Ningún ingreso registrado en el año.
Bem ou conta|Asset or account|Bien o cuenta
Pago a|Paid to|Pagado a
Nenhuma despesa de saúde, educação, previdência ou pensão no ano.|No health, education, pension or alimony expenses this year.|Ningún gasto de salud, educación, previsión o pensión en el año.
Saldo atual|Current balance|Saldo actual
Pago em|Paid on|Pagado el
Rendimentos recebidos|Income received|Ingresos recibidos
Despesas dedutíveis|Deductible expenses|Gastos deducibles
Bens e direitos|Assets and rights|Bienes y derechos
Dívidas e ônus|Debts and liens|Deudas y cargas
⚡ PIX automático|⚡ Automatic PIX|⚡ PIX automático
Com o PIX automático, o cliente paga e o acesso é|With automatic PIX, the customer pays and access is|Con el PIX automático, el cliente paga y el acceso es
liberado sozinho em segundos|released by itself within seconds|liberado solo en segundos
Como ligar (só precisa fazer uma vez)|How to turn it on (only once)|Cómo activarlo (solo una vez)
Ligar PIX automático|Turn on automatic PIX|Activar PIX automático
Desligar PIX automático|Turn off automatic PIX|Desactivar PIX automático
Já coloquei, ligar|Done, turn it on|Ya lo puse, activar
PIX automático desligado.|Automatic PIX turned off.|PIX automático desactivado.
PIX automático ligado!|Automatic PIX turned on!|¡PIX automático activado!
🐞 Erros do aplicativo|🐞 App errors|🐞 Errores de la aplicación
Erros do app|App errors|Errores de la app
últimos 90 dias|last 90 days|últimos 90 días
Quando algo dá errado no aparelho de um cliente, o Prumo registra aqui a mensagem técnica (nunca valores nem dados financeiros). Envie estas mensagens para quem cuida do sistema corrigir.|When something goes wrong on a customer's device, Prumo records the technical message here (never amounts or financial data). Send these messages to whoever maintains the system.|Cuando algo falla en el dispositivo de un cliente, Prumo registra aquí el mensaje técnico (nunca valores ni datos financieros). Envíe estos mensajes a quien mantiene el sistema.
Limpar a lista|Clear the list|Limpiar la lista
Limpar erros|Clear errors|Limpiar errores
Apagar todos os erros registrados?|Delete all recorded errors?|¿Borrar todos los errores registrados?
Nenhum erro registrado. 🎉|No errors recorded. 🎉|Ningún error registrado. 🎉
(sem detalhes)|(no details)|(sin detalles)
Não foi possível carregar.|Couldn't load.|No fue posible cargar.
Tudo salvo na nuvem|Everything saved in the cloud|Todo guardado en la nube
Enviando…|Sending…|Enviando…
Sem internet|No internet|Sin internet
na fila|queued|en cola
Salvo às|Saved at|Guardado a las
Para renovar ou mudar de plano, acesse|To renew or change your plan, go to|Para renovar o cambiar de plan, acceda a
pelo navegador do celular ou do computador e entre com o seu CPF.|in your phone or computer browser and sign in with your CPF.|desde el navegador del celular o de la computadora y entre con su CPF.
pelo navegador do celular ou do computador, com o mesmo CPF e senha. Depois é só voltar aqui.|in your phone or computer browser, with the same CPF and password. Then just come back here.|desde el navegador del celular o de la computadora, con el mismo CPF y contraseña. Después solo vuelva aquí.
🔒 Proteção de nível bancário|🔒 Bank-grade protection|🔒 Protección de nivel bancario
O Prumo organiza contas, cartões, custos fixos e variáveis, metas e contas a pagar num só lugar, no computador e no celular. Você enxerga o mês inteiro antes dele acontecer.|Prumo organizes accounts, cards, fixed and variable costs, goals and bills in one place, on computer and phone. You see the whole month before it happens.|Prumo organiza cuentas, tarjetas, costos fijos y variables, metas y cuentas por pagar en un solo lugar, en la computadora y el celular. Usted ve el mes entero antes de que suceda.
✓ Sem anúncios|✓ No ads|✓ Sin anuncios
✓ Seus dados não são vendidos|✓ Your data is never sold|✓ Sus datos no se venden
✓ Funciona no celular|✓ Works on your phone|✓ Funciona en el celular
Saldo em contas|Account balance|Saldo en cuentas
Meta: Viagem de férias|Goal: Vacation trip|Meta: Viaje de vacaciones
✅ Fatura paga!|✅ Statement paid!|✅ ¡Factura pagada!
🏆 Nova conquista|🏆 New achievement|🏆 Nuevo logro
Tudo o que você precisa para ter controle|Everything you need to be in control|Todo lo que necesita para tener el control
Feito para quem quer clareza, não complicação.|Made for people who want clarity, not complication.|Hecho para quien quiere claridad, no complicación.
Seus dados financeiros merecem o mesmo cuidado de um banco.|Your financial data deserves the same care as a bank's.|Sus datos financieros merecen el mismo cuidado que un banco.
Um preço justo, sem mensalidade escondida|A fair price, no hidden fees|Un precio justo, sin cuotas ocultas
Pague com PIX e comece a usar assim que o pagamento for confirmado.|Pay with PIX and start using it as soon as payment is confirmed.|Pague con PIX y empiece a usarlo apenas se confirme el pago.
Acesso completo|Full access|Acceso completo
Todos os recursos, sem limite de lançamentos|All features, unlimited entries|Todas las funciones, sin límite de movimientos
Computador e celular, onde você estiver|Computer and phone, wherever you are|Computadora y celular, donde esté
Relatórios, planilhas e PDF|Reports, spreadsheets and PDF|Informes, planillas y PDF
Importação de extrato do banco|Bank statement import|Importación de extracto bancario
Use seu código|Use your code|Use su código
por mês|per month|por mes
por 1 ano|for 1 year|por 1 año
acesso vitalício|lifetime access|acceso de por vida
Controle de contas, cartões, orçamentos e metas, com proteção de nível bancário.|Manage accounts, cards, budgets and goals, with bank-grade protection.|Control de cuentas, tarjetas, presupuestos y metas, con protección de nivel bancario.
Saldo real e previsto, mês a mês|Actual and projected balance, month by month|Saldo real y previsto, mes a mes
Faturas de cartão calculadas sozinhas|Card statements calculated automatically|Facturas de tarjeta calculadas solas
Pontuação de saúde financeira|Financial health score|Puntuación de salud financiera
🔒 Criptografia de ponta a ponta na conexão · dados protegidos pela LGPD|🔒 End-to-end encrypted connection · data protected under LGPD|🔒 Cifrado de extremo a extremo en la conexión · datos protegidos por la LGPD
Painel que mostra a verdade|A dashboard that tells the truth|Panel que muestra la verdad
Saldo de hoje, saldo previsto para o fim do mês e para onde foi cada real, em gráficos claros.|Today's balance, projected end-of-month balance and where every real went, in clear charts.|Saldo de hoy, saldo previsto para fin de mes y a dónde fue cada real, en gráficos claros.
Separe o que é compromisso todo mês do que dá para cortar. Saiba exatamente onde economizar.|Separate monthly commitments from what can be cut. Know exactly where to save.|Separe los compromisos de cada mes de lo que se puede recortar. Sepa exactamente dónde ahorrar.
Cartões sem surpresa|Cards without surprises|Tarjetas sin sorpresas
Faturas calculadas pela data de fechamento, parcelas no lugar certo e limite disponível na hora.|Statements calculated by closing date, installments in the right place and available limit instantly.|Facturas calculadas por fecha de cierre, cuotas en el lugar correcto y límite disponible al instante.
Metas que andam|Goals that move|Metas que avanzan
Viagem, reserva, carro: o Prumo diz quanto guardar por mês para chegar lá no prazo.|Trip, savings, car: Prumo tells you how much to save each month to get there on time.|Viaje, reserva, auto: Prumo dice cuánto guardar por mes para llegar a tiempo.
Lista e calendário com o que vence, alerta de atraso e baixa com um toque.|List and calendar of what's due, late alerts and one-tap payment.|Lista y calendario de lo que vence, alerta de atraso y pago con un toque.
Uma nota de 0 a 100 e conquistas que mostram sua evolução mês a mês.|A 0–100 score and achievements that show your progress month by month.|Una nota de 0 a 100 y logros que muestran su evolución mes a mes.
Senha que ninguém vê|A password nobody sees|Contraseña que nadie ve
Guardada só como código irreversível (bcrypt). Nem o administrador consegue ler.|Stored only as an irreversible code (bcrypt). Not even the administrator can read it.|Guardada solo como código irreversible (bcrypt). Ni el administrador puede leerla.
Cofre individual|Individual vault|Bóveda individual
Regras no próprio banco de dados impedem qualquer pessoa de ver os dados de outra.|Rules inside the database prevent anyone from seeing another person's data.|Reglas en la propia base de datos impiden que alguien vea los datos de otra persona.
Duas etapas|Two-step|Dos pasos
Ative o código do aplicativo autenticador: mesmo com sua senha, ninguém entra.|Turn on the authenticator app code: even with your password, nobody gets in.|Active el código de la aplicación autenticadora: aun con su contraseña, nadie entra.
Bloqueio de tentativas|Attempt lockout|Bloqueo de intentos
Depois de 5 senhas erradas o acesso trava por 15 minutos. Saída automática por inatividade.|After 5 wrong passwords access locks for 15 minutes. Automatic sign-out when idle.|Tras 5 contraseñas incorrectas el acceso se bloquea 15 minutos. Salida automática por inactividad.
Cada entrada e alteração fica registrada para você conferir quando quiser.|Every sign-in and change is logged for you to check anytime.|Cada entrada y cambio queda registrado para que lo revise cuando quiera.
LGPD de verdade|Real data protection|LGPD de verdad
Baixe todos os seus dados ou apague sua conta pelo próprio aplicativo, quando quiser.|Download all your data or delete your account from the app itself, anytime.|Descargue todos sus datos o borre su cuenta desde la propia aplicación, cuando quiera.
O Prumo acessa minha conta do banco?|Does Prumo access my bank account?|¿Prumo accede a mi cuenta bancaria?
Não. Você lança os gastos ou importa o extrato que baixou do banco. O Prumo nunca pede senha de banco e não movimenta dinheiro.|No. You record expenses or import the statement you downloaded from your bank. Prumo never asks for a bank password and never moves money.|No. Usted registra los gastos o importa el extracto que descargó del banco. Prumo nunca pide contraseña bancaria y no mueve dinero.
Como funciona o pagamento?|How does payment work?|¿Cómo funciona el pago?
Você cria a conta, paga via PIX com o QR code que aparece na tela e avisa pelo botão “Já paguei”. Assim que o pagamento é confirmado, o acesso é liberado.|You create the account, pay via PIX with the QR code on screen and tap “I've paid”. Once payment is confirmed, access is released.|Usted crea la cuenta, paga por PIX con el código QR de la pantalla y avisa con el botón “Ya pagué”. Apenas se confirma el pago, el acceso se libera.
O que é o código de convite?|What is the invitation code?|¿Qué es el código de invitación?
É um código de uso único entregue pelo administrador do Prumo. Com ele, a conta é criada já liberada, sem pagamento.|It's a single-use code given by Prumo's administrator. With it, the account is created already active, without payment.|Es un código de uso único entregado por el administrador de Prumo. Con él, la cuenta se crea ya liberada, sin pago.
Quem pode ver meus dados?|Who can see my data?|¿Quién puede ver mis datos?
Só você. Nem o administrador do sistema consegue ver seus lançamentos: as regras de acesso ficam dentro do banco de dados.|Only you. Not even the system administrator can see your entries: access rules live inside the database.|Solo usted. Ni el administrador del sistema puede ver sus movimientos: las reglas de acceso están dentro de la base de datos.
E se eu esquecer a senha?|What if I forget my password?|¿Y si olvido la contraseña?
Ao criar a conta você recebe um código de recuperação. Com ele e seu CPF você cria uma nova senha a qualquer momento.|When you create the account you get a recovery code. With it and your CPF you can create a new password anytime.|Al crear la cuenta recibe un código de recuperación. Con él y su CPF crea una nueva contraseña en cualquier momento.
Como instalo no celular?|How do I install it on my phone?|¿Cómo lo instalo en el celular?
Toque em “Baixar o aplicativo”. No Android a instalação abre na hora. No iPhone, abra pelo Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.|Tap “Download the app”. On Android, installation opens right away. On iPhone, open it in Safari, tap Share and then “Add to Home Screen”.|Toque en “Descargar la aplicación”. En Android la instalación se abre al instante. En iPhone, abra en Safari, toque en Compartir y luego en “Agregar a inicio”.
Quem é o dono do Prumo?|Who owns Prumo?|¿Quién es el dueño de Prumo?
O Prumo é criação e propriedade intelectual da Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20), que também é a responsável pelo tratamento dos seus dados, conforme a LGPD.|Prumo is created by and the intellectual property of Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20), which is also responsible for processing your data under the LGPD.|Prumo es creación y propiedad intelectual de Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20), que también es responsable del tratamiento de sus datos, según la LGPD.
Suas finanças no prumo. ·|Your finances on track. ·|Sus finanzas en orden. ·
Prumo é um software de propriedade da|Prumo is software owned by|Prumo es un software propiedad de
Acesso bloqueado|Access blocked|Acceso bloqueado
Pagamento em conferência|Payment being checked|Pago en verificación
Recebemos seu aviso. Assim que o PIX for confirmado, seu acesso é liberado. Você pode fechar esta tela e entrar mais tarde.|We got your notice. As soon as the PIX is confirmed, your access is released. You can close this screen and sign in later.|Recibimos su aviso. Apenas se confirme el PIX, su acceso se libera. Puede cerrar esta pantalla y entrar más tarde.
Renove seu acesso|Renew your access|Renueve su acceso
Falta pouco!|Almost there!|¡Falta poco!
Sua conta foi criada. Pague com PIX para liberar o acesso.|Your account was created. Pay with PIX to unlock access.|Su cuenta fue creada. Pague con PIX para liberar el acceso.
💠 Pagar com PIX|💠 Pay with PIX|💠 Pagar con PIX
🎟️ Tenho um código|🎟️ I have a code|🎟️ Tengo un código
Convite gratuito, uso único|Free invitation, single use|Invitación gratuita, uso único
Ver o código “copia e cola”|See the “copy and paste” code|Ver el código “copiar y pegar”
↻ Verificar de novo|↻ Check again|↻ Verificar de nuevo
💬 Falar com o suporte|💬 Talk to support|💬 Hablar con soporte
Voltar e usar outra conta|Go back and use another account|Volver y usar otra cuenta
Criar nova senha|Create new password|Crear nueva contraseña
Salvar nova senha|Save new password|Guardar nueva contraseña
Guarde seu código de recuperação|Keep your recovery code|Guarde su código de recuperación
Guardei meu código em lugar seguro.|I saved my code somewhere safe.|Guardé mi código en un lugar seguro.
Copiar endereço|Copy address|Copiar dirección
Endereço copiado.|Address copied.|Dirección copiada.
Adicione à tela do iPhone|Add to your iPhone screen|Agregue a la pantalla del iPhone
Instalando o Prumo…|Installing Prumo…|Instalando Prumo…
Seus dados estão salvos e protegidos na nuvem|Your data is saved and protected in the cloud|Sus datos están guardados y protegidos en la nube
Saída por inatividade|Signed out for inactivity|Salida por inactividad
Você saiu automaticamente por ficar sem usar o aplicativo. Entre de novo.|You were signed out automatically for not using the app. Sign in again.|Salió automáticamente por no usar la aplicación. Entre de nuevo.
🔄 Renovação e mudança de plano|🔄 Renewal and plan changes|🔄 Renovación y cambio de plan
💬 Falar com o administrador|💬 Talk to the administrator|💬 Hablar con el administrador
✉️ Enviar e-mail|✉️ Send e-mail|✉️ Enviar e-mail
🧾 Cobrança em aberto|🧾 Open charge|🧾 Cobro pendiente
Nos últimos 15 dias do seu período, o PIX de renovação aparece aqui sozinho. Pague pelo QR Code ou pelo código copia e cola: assim que o pagamento for conferido, a validade é estendida. Não precisa falar com ninguém.|In the last 15 days of your period, the renewal PIX shows up here by itself. Pay with the QR Code or the copy-and-paste code: once payment is checked, your access is extended. No need to talk to anyone.|En los últimos 15 días de su período, el PIX de renovación aparece aquí solo. Pague con el código QR o el código copiar y pegar: apenas se verifique el pago, la validez se extiende. No necesita hablar con nadie.
Fale com a administração do Prumo. O administrador ajusta o plano e o valor (inclusive com desconto) e a nova cobrança aparece aqui, com o PIX pronto.|Contact Prumo's administration. The administrator adjusts the plan and price (including discounts) and the new charge shows up here, with the PIX ready.|Hable con la administración de Prumo. El administrador ajusta el plan y el valor (incluso con descuento) y el nuevo cobro aparece aquí, con el PIX listo.
Lembretes de contas|Bill reminders|Recordatorios de cuentas
O Prumo avisa neste aparelho as contas que vencem e as que ficaram atrasadas.|Prumo notifies you on this device about bills coming due and overdue ones.|Prumo avisa en este dispositivo las cuentas que vencen y las atrasadas.
Bloqueio do aplicativo|App lock|Bloqueo de la aplicación
Pede um PIN ou a sua digital/rosto sempre que o Prumo for aberto ou ficar mais de 1 minuto em segundo plano. Bom para quando alguém pega o seu celular.|Asks for a PIN or your fingerprint/face whenever Prumo is opened or stays in the background for more than 1 minute. Good for when someone picks up your phone.|Pide un PIN o su huella/rostro cada vez que Prumo se abre o queda más de 1 minuto en segundo plano. Útil cuando alguien toma su celular.
este aparelho|this device|este dispositivo
Saída do sistema|Signed out|Salida del sistema
Conta criada com código de acesso|Account created with access code|Cuenta creada con código de acceso
Pela Lei Geral de Proteção de Dados (LGPD), você pode ver, corrigir, baixar e apagar seus dados. Seus dados não são vendidos nem compartilhados.|Under Brazil's data protection law (LGPD), you can view, correct, download and delete your data. Your data is never sold or shared.|Según la Ley General de Protección de Datos (LGPD), puede ver, corregir, descargar y borrar sus datos. Sus datos no se venden ni se comparten.
Baixar todos os meus dados (JSON)|Download all my data (JSON)|Descargar todos mis datos (JSON)
Lançamentos em planilha (CSV)|Entries as spreadsheet (CSV)|Movimientos en planilla (CSV)
Apaga|Permanently deletes|Borra
definitivamente|permanently|definitivamente
sua conta e todos os dados: contas, cartões, lançamentos, metas e histórico. Não tem volta. Baixe seus dados antes, se quiser guardar.|your account and all data: accounts, cards, entries, goals and history. There's no going back. Download your data first if you want to keep it.|su cuenta y todos los datos: cuentas, tarjetas, movimientos, metas e historial. No tiene vuelta atrás. Descargue sus datos antes si quiere guardarlos.
Digite EXCLUIR para confirmar|Type EXCLUIR to confirm|Escriba EXCLUIR para confirmar
Excluir tudo para sempre|Delete everything forever|Borrar todo para siempre
Patrimônio (contas + guardado)|Net worth (accounts + savings)|Patrimonio (cuentas + ahorros)
renda mínima mensal só para cobrir os fixos|minimum monthly income just to cover fixed costs|ingreso mínimo mensual solo para cubrir los fijos
Fixo ou variável vem do lançamento; se não estiver marcado, vem da categoria (ajuste em “Categorias e favorecidos”).|Fixed or variable comes from the entry; if not set, it comes from the category (adjust in “Categories and payees”).|Fijo o variable viene del movimiento; si no está marcado, viene de la categoría (ajuste en “Categorías y beneficiarios”).
Conta|Account|Cuenta
· Dívida em cartões (compras não pagas):|· Card debt (unpaid purchases):|· Deuda en tarjetas (compras no pagadas):
para o essencial (moradia, mercado, saúde, transporte),|for essentials (housing, groceries, health, transport),|para lo esencial (vivienda, mercado, salud, transporte),
para estilo de vida (lazer, restaurantes, compras) e|for lifestyle (leisure, restaurants, shopping) and|para estilo de vida (ocio, restaurantes, compras) y
para o futuro (investir, reserva, quitar dívidas).|for the future (investing, savings, paying off debt).|para el futuro (invertir, reserva, saldar deudas).
Cada categoria pertence a um grupo. Ajuste em “Categorias e favorecidos”.|Each category belongs to a group. Adjust in “Categories and payees”.|Cada categoría pertenece a un grupo. Ajuste en “Categorías y beneficiarios”.
investido + o que sobrou|invested + what was left|invertido + lo que sobró
Nenhum lançamento com favorecido no período.|No entries with a payee in this period.|Ningún movimiento con beneficiario en el período.
(saldo em conta)|(account balance)|(saldo en cuenta)
. Para aparecer aqui, escolha o favorecido em “Mais detalhes” ao lançar (cadastre em Categorias e favorecidos). Educação tem limite anual por pessoa; saúde não tem limite.|. To show up here, choose the payee under “More details” when recording (add them in Categories and payees). Education has a yearly limit per person; health has no limit.|. Para aparecer aquí, elija el beneficiario en “Más detalles” al registrar (regístrelo en Categorías y beneficiarios). Educación tiene límite anual por persona; salud no tiene límite.
Declare as dívidas acima de R$ 5.000,00 em 31/12. O valor aqui é o saldo de hoje: confira o saldo em 31/12 no extrato do credor.|Declare debts above R$ 5,000.00 on Dec 31. The amount here is today's balance: check the Dec 31 balance on the lender's statement.|Declare las deudas superiores a R$ 5.000,00 al 31/12. El valor aquí es el saldo de hoy: verifique el saldo al 31/12 en el extracto del acreedor.
🔒 Por segurança, a administração só vê cadastro, pagamentos e códigos. As finanças de cada pessoa continuam visíveis só para ela.|🔒 For security, the administration only sees sign-ups, payments and codes. Each person's finances stay visible only to them.|🔒 Por seguridad, la administración solo ve registros, pagos y códigos. Las finanzas de cada persona siguen visibles solo para ella.
Abra o aplicativo do seu banco, procure o PIX recebido com o mesmo valor (o identificador aparece na descrição) e só então confirme.|Open your bank's app, find the PIX received with the same amount (the identifier appears in the description) and only then confirm.|Abra la aplicación de su banco, busque el PIX recibido con el mismo valor (el identificador aparece en la descripción) y solo entonces confirme.
Ainda não há pagamentos.|No payments yet.|Aún no hay pagos.
Cada código vale para|Each code is valid for|Cada código vale para
uma única pessoa|a single person|una sola persona
. Depois de usado, não funciona mais.|. Once used, it no longer works.|. Después de usado, ya no funciona.
Preço do acesso|Access price|Precio del acceso
Sua chave PIX|Your PIX key|Su clave PIX
WhatsApp da administração|Administration WhatsApp|WhatsApp de la administración
Os clientes usam este número para falar sobre o plano.|Customers use this number to talk about their plan.|Los clientes usan este número para hablar sobre el plan.
Faça um teste: pague R$ 0,01 para essa chave com o QR abaixo (usando um valor de teste) e veja se o nome do recebedor aparece certinho no seu banco.|Run a test: pay R$ 0.01 to this key with the QR below (using a test amount) and check that the recipient's name shows correctly in your bank.|Haga una prueba: pague R$ 0,01 a esta clave con el QR de abajo (con un valor de prueba) y vea si el nombre del receptor aparece bien en su banco.
— você não precisa conferir cada pagamento. O Mercado Pago cobra uma pequena taxa por PIX recebido (consulte a taxa atual no site deles).|— you don't need to check each payment. Mercado Pago charges a small fee per PIX received (see the current fee on their website).|— no necesita verificar cada pago. Mercado Pago cobra una pequeña tarifa por PIX recibido (consulte la tarifa actual en su sitio).
Os clientes recebem o PIX da sua chave e você confirma em “Pagamentos”.|Customers get the PIX for your key and you confirm in “Payments”.|Los clientes reciben el PIX de su clave y usted confirma en “Pagos”.
Os clientes já recebem o QR Code do Mercado Pago.|Customers already get the Mercado Pago QR Code.|Los clientes ya reciben el código QR de Mercado Pago.
Crie uma conta no|Create an account at|Cree una cuenta en
(pode ser a da empresa) e entre em|(can be the company's) and go to|(puede ser la de la empresa) y entre en
Seu negócio → Configurações → Credenciais|Your business → Settings → Credentials|Su negocio → Configuración → Credenciales
(ou em “Suas integrações”).|(or “Your integrations”).|(o en “Sus integraciones”).
Copie o|Copy the|Copie el
Access Token de produção|production Access Token|Access Token de producción
(começa com|(starts with|(empieza con
No Supabase, projeto Prumo:|In Supabase, Prumo project:|En Supabase, proyecto Prumo:
. Nome:|. Name:|. Nombre:
, valor: o token copiado. Salve.|, value: the copied token. Save.|, valor: el token copiado. Guarde.
Volte aqui e toque em|Come back here and tap|Vuelva aquí y toque en
. Faça um teste com um cliente de teste.|. Run a test with a test customer.|. Haga una prueba con un cliente de prueba.
Pagamento confirmado! Seu acesso já foi renovado. 🎉|Payment confirmed! Your access has been renewed. 🎉|¡Pago confirmado! Su acceso ya fue renovado. 🎉
`;
  const MESES = { pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] };
  const CURTOS = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] };
  const SEMANA = { pt: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] };

  const Idioma = {
    OPCOES, atual,
    nome: c => (OPCOES.find(o => o[0] === (c || atual)) || OPCOES[0])[1],
    definir(c) { if (!OPCOES.some(o => o[0] === c) || c === atual) return; try { localStorage.setItem('prumo_idioma', c); } catch { } location.reload(); },
    t: s => s
  };
  window.Idioma = Idioma;
  document.documentElement.lang = atual === 'pt' ? 'pt-BR' : atual;
  if (atual === 'pt') return;

  const col = atual === 'en' ? 1 : 2, D = new Map();
  DIC.split('\n').forEach(l => { const p = l.split('|'); if (p.length >= 3 && p[0].trim()) D.set(p[0].trim(), (p[col] || p[1]).trim()); });
  const cap = (orig, tr) => orig[0] && orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase() ? tr[0].toUpperCase() + tr.slice(1) : tr;
  const reMes = new RegExp(`\\b(${MESES.pt.join('|')})\\b`, 'gi'), reSem = new RegExp(`\\b(${SEMANA.pt.join('|')})(-feira)?\\b`, 'gi');
  const reCurto = new RegExp(`^(${CURTOS.pt.join('|')})(/\\d\\d)?$`, 'i');
  function datas(s) {   // "quinta, 10 de dezembro de 2026" → "Thursday, 10 December 2026"
    let r = s.replace(/(\d{1,2}) de (\p{L}+)(?: de (\d{4}))?/gu, (m, d, mes, ano) => { const i = MESES.pt.indexOf(mes.toLowerCase()); if (i < 0) return m;
      return atual === 'en' ? `${MESES.en[i]} ${d}${ano ? ', ' + ano : ''}` : `${d} de ${MESES.es[i]}${ano ? ' de ' + ano : ''}`; });
    r = r.replace(reMes, m => cap(m, MESES[atual][MESES.pt.indexOf(m.toLowerCase())]));
    r = r.replace(/(?<!\p{L})(hoje|amanhã|ontem)(?!\p{L})/giu, m => cap(m, { hoje: ['today', 'hoy'], amanhã: ['tomorrow', 'mañana'], ontem: ['yesterday', 'ayer'] }[m.toLowerCase()][col - 1]));
    r = r.replace(reSem, m => { const i = SEMANA.pt.indexOf(m.toLowerCase().replace('-feira', '')); return i < 0 ? m : cap(m, SEMANA[atual][i]); });
    return r;
  }
  const REGRAS = [
    [/^(\d+) lançamento\(s\)$/, m => atual === 'en' ? `${m[1]} entr${m[1] === '1' ? 'y' : 'ies'}` : `${m[1]} movimiento(s)`],
    [/^(\d+) conta\(s\)$/, m => atual === 'en' ? `${m[1]} account(s)` : `${m[1]} cuenta(s)`],
    [/^(\d+) ativa\(s\) ·$/, m => atual === 'en' ? `${m[1]} active ·` : `${m[1]} activa(s) ·`],
    [/^(\d+) dia\(s\)$/, m => atual === 'en' ? `${m[1]} day(s)` : `${m[1]} día(s)`],
    [/^🔥 (\d+) dias seguidos$/, m => atual === 'en' ? `🔥 ${m[1]} days in a row` : `🔥 ${m[1]} días seguidos`],
    [/^Saldo previsto em (.+)$/, m => (atual === 'en' ? 'Expected balance on ' : 'Saldo previsto el ') + m[1]],
    [/^Vence (.+)$/, m => (atual === 'en' ? 'Due ' : 'Vence ') + datas(m[1])],
    [/^Venceu (.+)$/, m => (atual === 'en' ? 'Was due ' : 'Venció ') + datas(m[1])],
    [/^Fatura atual · vence (.+)$/, m => (atual === 'en' ? 'Current bill · due ' : 'Factura actual · vence ') + m[1]],
    [/^Fecha dia (\d+)$/, m => (atual === 'en' ? 'Closes on day ' : 'Cierra el día ') + m[1]],
    [/^Olá, (.+)$/, m => (atual === 'en' ? 'Hello, ' : 'Hola, ') + m[1]],
    [/^(\p{L}+) (\d{4})$/u, m => MESES.pt.includes(m[1].toLowerCase()) ? cap(m[1], MESES[atual][MESES.pt.indexOf(m[1].toLowerCase())]) + ' ' + m[2] : null],
    [/^(\p{L}+)$/u, m => MESES.pt.includes(m[1].toLowerCase()) ? cap(m[1], MESES[atual][MESES.pt.indexOf(m[1].toLowerCase())]) : null],
    [reCurto, m => { const i = CURTOS.pt.indexOf(m[1].toLowerCase()); return CURTOS[atual][i] + (m[2] || ''); }],
    [/^Cliente desde (.+)\.$/, m => (atual === 'en' ? 'Customer since ' : 'Cliente desde ') + m[1] + '.'],
    [/^(.+) \(([\d%]+)\)$/, m => { const x = D.get(m[1]); return x ? `${x} (${m[2]})` : null; }],
    [/^fatura (\d\d\/\d{4})$/, m => (atual === 'en' ? 'bill ' : 'factura ') + m[1]],
    [/^(\d+) lanç\.$/, m => m[1] + (atual === 'en' ? ' entries' : ' mov.')],
    [/^(\d+%) das despesas$/, m => m[1] + (atual === 'en' ? ' of expenses' : ' de los gastos')],
    [/^(\d+%) da renda( do mês)?$/, m => m[1] + (atual === 'en' ? ' of income' : ' del ingreso')],
    [/^(.+?): ((?:R\$|-?\d).*R?\$?.*)$/, m => { const x = D.get(m[1]); return x ? `${x}: ${m[2]}` : null; }],
    [/^Definir um limite de (.+)$/, m => (atual === 'en' ? 'Set a limit for ' : 'Definir un límite para ') + (D.get(m[1]) || m[1])],
    [/^Editar o limite de (.+)$/, m => (atual === 'en' ? 'Edit the limit for ' : 'Editar el límite de ') + (D.get(m[1]) || m[1])],
    [/^Ver faturas do (.+)$/, m => (atual === 'en' ? 'See bills for ' : 'Ver facturas de ') + m[1]],
    [/^até (\d\d\/\d\d\/\d{4})$/, m => (atual === 'en' ? 'by ' : 'hasta ') + m[1]],
    [/^por mês durante (\d+) meses para chegar lá\.$/, m => atual === 'en' ? `per month for ${m[1]} months to get there.` : `por mes durante ${m[1]} meses para llegar.`],
    [/^\/mês$/, () => atual === 'en' ? '/month' : '/mes'],
    [/^ideal até (\d+%)$/, m => (atual === 'en' ? 'ideal up to ' : 'ideal hasta ') + m[1]],
    [/^parcelas$/, () => atual === 'en' ? 'payments' : 'cuotas'],
    [/^Parcela ((?:R\$|\d).+)$/, m => (atual === 'en' ? 'Payment ' : 'Cuota ') + m[1]],
    [/^juros ([\d,]+%) ao mês$/, m => atual === 'en' ? `interest ${m[1]} per month` : `interés ${m[1]} al mes`],
    [/^quita em ~(\d+) meses \((.+)\)$/, m => atual === 'en' ? `paid off in ~${m[1]} months (${datas(m[2])})` : `se salda en ~${m[1]} meses (${datas(m[2])})`],
    [/^Plano ativo até (.+)$/, m => (atual === 'en' ? 'Plan active until ' : 'Plan activo hasta ') + m[1]],
    [/^Versão ([\d.]+)$/, m => (atual === 'en' ? 'Version ' : 'Versión ') + m[1]],
    [/^Fatura (.+)$/, m => (atual === 'en' ? 'Bill ' : 'Factura ') + m[1]],
    [/^([\d,]+) meses$/, m => m[1] + (atual === 'en' ? ' months' : ' meses')],
    [/^Os variáveis são onde dá para economizar mais rápido\. Os maiores: (.+)$/, m => D.get('Os variáveis são onde dá para economizar mais rápido. Os maiores:') + ' ' + m[1].split(/, ?/).map(x => { const y = x.replace(/\.$/, ''), t = D.get(y); return t ? t + (x.endsWith('.') ? '.' : '') : x; }).join(', ')],
    [/^estão ([\d.,]+%) acima da sua média dos últimos 3 meses\.$/, m => atual === 'en' ? `are ${m[1]} above your last 3 months average.` : `están ${m[1]} por encima de su promedio de los últimos 3 meses.`],
    [/^(hoje|amanhã|ontem)$/i, m => cap(m[1], { hoje: ['today', 'hoy'], amanhã: ['tomorrow', 'mañana'], ontem: ['yesterday', 'ayer'] }[m[1].toLowerCase()][col - 1])],
    [/^(\d+) de (\d+) concluídos — leva poucos minutos e deixa o Prumo pronto para você$/, m => atual === 'en' ? `${m[1]} of ${m[2]} done — takes a few minutes and gets Prumo ready for you` : `${m[1]} de ${m[2]} completados — toma pocos minutos y deja Prumo listo para usted`],
    [/^Você tem um código ativo, criado em (.+)\. Sem ele não há como recuperar a conta se esquecer a senha\.$/, m => atual === 'en' ? `You have an active code, created on ${m[1]}. Without it there's no way to recover the account if you forget the password.` : `Tiene un código activo, creado el ${m[1]}. Sin él no hay forma de recuperar la cuenta si olvida la contraseña.`],
    [/^\(([\d.,]+%) sobre o que você guardou\)$/, m => atual === 'en' ? `(${m[1]} on what you saved)` : `(${m[1]} sobre lo que guardó)`],
    [/^🧾 Despesas que podem ser dedutíveis em (\d{4})$/, m => atual === 'en' ? `🧾 Possibly deductible expenses in ${m[1]}` : `🧾 Gastos que pueden ser deducibles en ${m[1]}`],
    [/^para ajudar a preencher a declaração \(entregue em (\d{4})\)\. (.+)$/, m => atual === 'en' ? `to help fill in the tax return (filed in ${m[1]}). Always check against the income statements from your employer, bank and broker — those are the official documents.` : `para ayudar a completar la declaración (entregada en ${m[1]}). Verifique siempre con los informes de su empleador, banco y corredora — son el documento oficial.`],
    [/^Chave PIX: (.+)$/, m => (atual === 'en' ? 'PIX key: ' : 'Clave PIX: ') + m[1]],
    [/^(\d+) minutos$/, m => m[1] + (atual === 'en' ? ' minutes' : ' minutos')],
    [/^1 hora$/, () => atual === 'en' ? '1 hour' : '1 hora'],
    [/^(.+) · Prumo$/, m => { const x = D.get(m[1]) ?? padrao(m[1]); return x != null ? x + ' · Prumo' : null; }],
  ];
  function traduzir(s) {
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), nucleo = m[2];
    if (!nucleo || !/\p{L}/u.test(nucleo)) return s;
    let r = D.get(nucleo);
    if (r == null) { const p = nucleo.match(/^([^\p{L}\p{N}(“"«]+)(.+)$/u); if (p) { const x = D.get(p[2]) ?? padrao(p[2]); if (x != null) r = p[1] + x; } }
    if (r == null) { const p = nucleo.match(/^(.+?)(\s*[:*…·.]+)$/u); if (p) { const x = D.get(p[1]); if (x != null) r = x + p[2]; } }
    if (r == null) r = padrao(nucleo);
    if (r == null && nucleo.includes(' · ')) {   // "Categoria · Conta · fatura 01/2027": traduz cada pedaço
      const partes = nucleo.split(' · '), tr = partes.map(traduzir);
      if (tr.some((x, i) => x !== partes[i])) r = tr.join(' · ');
    }
    return r == null ? s : m[1] + r + m[3];
  }
  function padrao(s) { for (const [re, f] of REGRAS) { re.lastIndex = 0; const m = s.match(re); if (m) { const r = f(m); if (r != null) return r; } } return null; }
  Idioma.t = s => typeof s === 'string' ? traduzir(s) : s;

  const PULAR = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
  const ATRIBUTOS = ['placeholder', 'title', 'aria-label'];
  function noTexto(n) {
    const pai = n.parentElement; if (!pai || PULAR.has(pai.tagName) || pai.closest('[data-sem-traducao], .termos')) return;
    const v = n.nodeValue, t = traduzir(v); if (t !== v) n.nodeValue = t;
  }
  function elemento(el) {
    if (el.nodeType !== 1 || PULAR.has(el.tagName) || el.closest('[data-sem-traducao], .termos')) return;
    for (const a of ATRIBUTOS) { const v = el.getAttribute(a); if (v) { const t = traduzir(v); if (t !== v) el.setAttribute(a, t); } }
  }
  function percorrer(raiz) {
    if (raiz.nodeType === 3) return noTexto(raiz);
    if (raiz.nodeType !== 1) return;
    elemento(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? noTexto(n) : elemento(n);
  }
  const obs = new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === 'characterData') noTexto(m.target);
      else if (m.type === 'attributes') elemento(m.target);
      else m.addedNodes.forEach(percorrer);
    }
  });
  const iniciar = () => { percorrer(document.documentElement); obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
