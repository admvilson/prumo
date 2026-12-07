/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — idiomas. O aplicativo é escrito em português; em inglês ou espanhol, cada texto que aparece na tela é trocado pela tradução
   do dicionário abaixo (linhas "português|inglês|espanhol"). Valores continuam em reais (R$) e datas no formato dia/mês/ano. */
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
    [/^(.+?): (R\$\s.+)$/, m => { const x = D.get(m[1]); return x ? `${x}: ${m[2]}` : null; }],
    [/^Definir um limite de (.+)$/, m => (atual === 'en' ? 'Set a limit for ' : 'Definir un límite para ') + (D.get(m[1]) || m[1])],
    [/^Editar o limite de (.+)$/, m => (atual === 'en' ? 'Edit the limit for ' : 'Editar el límite de ') + (D.get(m[1]) || m[1])],
    [/^Ver faturas do (.+)$/, m => (atual === 'en' ? 'See bills for ' : 'Ver facturas de ') + m[1]],
    [/^até (\d\d\/\d\d\/\d{4})$/, m => (atual === 'en' ? 'by ' : 'hasta ') + m[1]],
    [/^por mês durante (\d+) meses para chegar lá\.$/, m => atual === 'en' ? `per month for ${m[1]} months to get there.` : `por mes durante ${m[1]} meses para llegar.`],
    [/^\/mês$/, () => atual === 'en' ? '/month' : '/mes'],
    [/^ideal até (\d+%)$/, m => (atual === 'en' ? 'ideal up to ' : 'ideal hasta ') + m[1]],
    [/^parcelas$/, () => atual === 'en' ? 'payments' : 'cuotas'],
    [/^Parcela (R\$\s.+)$/, m => (atual === 'en' ? 'Payment ' : 'Cuota ') + m[1]],
    [/^juros ([\d,]+%) ao mês$/, m => atual === 'en' ? `interest ${m[1]} per month` : `interés ${m[1]} al mes`],
    [/^quita em ~(\d+) meses \((.+)\)$/, m => atual === 'en' ? `paid off in ~${m[1]} months (${datas(m[2])})` : `se salda en ~${m[1]} meses (${datas(m[2])})`],
    [/^Plano ativo até (.+)$/, m => (atual === 'en' ? 'Plan active until ' : 'Plan activo hasta ') + m[1]],
    [/^Versão ([\d.]+)$/, m => (atual === 'en' ? 'Version ' : 'Versión ') + m[1]],
    [/^Fatura (.+)$/, m => (atual === 'en' ? 'Bill ' : 'Factura ') + m[1]],
    [/^([\d,]+) meses$/, m => m[1] + (atual === 'en' ? ' months' : ' meses')],
    [/^Os variáveis são onde dá para economizar mais rápido\. Os maiores: (.+)$/, m => D.get('Os variáveis são onde dá para economizar mais rápido. Os maiores:') + ' ' + m[1].split(/, ?/).map(x => { const y = x.replace(/\.$/, ''), t = D.get(y); return t ? t + (x.endsWith('.') ? '.' : '') : x; }).join(', ')],
    [/^estão ([\d.,]+%) acima da sua média dos últimos 3 meses\.$/, m => atual === 'en' ? `are ${m[1]} above your last 3 months average.` : `están ${m[1]} por encima de su promedio de los últimos 3 meses.`],
    [/^(hoje|amanhã|ontem)$/i, m => cap(m[1], { hoje: ['today', 'hoy'], amanhã: ['tomorrow', 'mañana'], ontem: ['yesterday', 'ayer'] }[m[1].toLowerCase()][col - 1])],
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
