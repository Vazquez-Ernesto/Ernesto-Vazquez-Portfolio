# RFC-005 — Integración y evaluación de IA: GenerateScenarios

| Campo | Valor |
| --- | --- |
| Estado | Draft |
| Versión | 0.1 |
| Madurez de evidencia | H1 — Hipótesis falsable, pendiente de piloto |
| Ruta | Architectural |
| Autor | Ernesto Vázquez |
| Fecha | 2026-08-29 |
| Depende de | RFC-000 — Constitución EAPA; RFC-001 — Engineering Loop |
| Reemplaza | Nada |
| Habilita | EL-PILOT-006 — Primera capability probabilística |

> **La arquitectura no se decreta: se gana con evidencia.**

Esta RFC responde a la decisión diferida declarada en RFC-000 §23: *"Integración y evaluación de IA: RFC-005, cuando exista un caso real."* El caso real ahora existe.

## 1. Resumen

`GenerateScenarios` es la primera capability probabilística de la plataforma. Recibe una user story con criterios de aceptación y devuelve un conjunto de escenarios BDD en Gherkin, etiquetados por criterio cubierto y por tipo de caso.

La capability se implementa **dos veces detrás del mismo puerto**: un generador determinístico por plantillas y un generador basado en LLM. Ambos se miden con el mismo harness de evaluación sobre el mismo golden set.

Esta RFC no aprueba "usar IA". Aprueba **medir si la IA aporta valor adicional** en un caso concreto, y publicar el resultado sea cual sea.

## 2. Problema

RFC-000 P5 establece que el sistema DEBE preferir ejecución determinística cuando satisface el caso de uso, y que la IA requiere una hipótesis de valor adicional y evaluación específica.

Hasta hoy ese principio es prosa. No fue ejercido nunca: las dos capabilities existentes (`QueryPortfolioKnowledge`, `TraceSkillEvidence`) son determinísticas y nunca se comparó una alternativa probabilística contra ellas.

Al mismo tiempo, la categoría "AI in QA" del catálogo público de skills está completamente `untraced`: cinco afirmaciones autodeclaradas sin ningún artefacto público que las respalde. Es el hueco de evidencia más grande del portfolio.

Existe además un antecedente a corregir. El experimento `ernesto-agents` introdujo un router de prompts multi-agente sobre el contenido del portfolio, sin contrato de capability, sin criterios de evaluación y sin RFC. Reemplazaba con un LLM lo que una función determinística ya resolvía con evidencia trazable — precisamente el anti-principio que el manifiesto prohíbe. Esta RFC lo reencuadra como baseline descartado, no lo oculta.

## 3. Por qué este caso y no un asistente conversacional

Un asistente que responde sobre el contenido del portfolio fue evaluado y rechazado como primer caso probabilístico:

1. Duplica una capability determinística existente que ya responde con provenance y fail-closed.
2. Su salida es texto libre: la evaluación depende de juicio humano o de otro modelo, no de criterios mecánicos.
3. No traza ninguna skill que no esté ya respaldada.

`GenerateScenarios` fue seleccionada porque su salida es **una gramática formal**. Gherkin puede parsearse con el parser oficial de Cucumber, lo que permite construir un harness de evaluación mayoritariamente determinístico. La evaluación es el aporte diferencial de esta capability, no la generación.

## 4. Contrato de la capability

Conforme a RFC-000 §11, la capability declara:

### 4.1 Entrada

```text
UserStory
  id                : identificador estable
  asA / iWant / soThat : rol, necesidad, valor
  criteria[]        : criterios de aceptación con id estable (AC-1, AC-2, ...)
  locale            : en | es
```

Una historia sin criterios de aceptación explícitos está fuera de alcance y se rechaza.

### 4.2 Salida

```text
ScenarioSuite
  featureName
  scenarios[]
    name
    kind          : HAPPY_PATH | EDGE_CASE | NEGATIVE
    coveredCriteria[] : ids de criterio, emitidos como tags Gherkin (@AC-1)
    steps[]       : keyword (GIVEN|WHEN|THEN|AND|BUT) + texto
```

El etiquetado por criterio no es decorativo: es el mecanismo que hace la cobertura **mecánicamente computable**. Ambas implementaciones DEBEN emitirlo.

### 4.3 Errores esperables

| Error | Condición |
| --- | --- |
| `StoryWithoutCriteria` | La historia no declara criterios de aceptación |
| `UnparseableOutput` | La salida del generador no es Gherkin válido |
| `GeneratorUnavailable` | El proveedor no responde dentro del presupuesto de latencia |
| `BudgetExceeded` | El costo por historia supera el límite configurado |

Ningún error se degrada silenciosamente a una salida vacía o parcial. Fail-closed, conforme a P8.

### 4.4 Conocimiento requerido

Ninguno externo a la entrada. La capability NO consulta el catálogo del portfolio, no persiste memoria y no aprende entre invocaciones. Es una función de historia a escenarios.

### 4.5 Políticas de seguridad y confidencialidad

- El golden set se compone exclusivamente de historias sintéticas escritas para este proyecto o de fuentes públicas.
- Ninguna historia, log, requerimiento o dato de un cliente entra al repositorio, al golden set ni al prompt. RFC-001 §26 aplica sin excepción.
- Las claves de proveedor se inyectan por entorno y nunca se versionan.

## 5. Arquitectura

Un puerto, dos implementaciones. La regla de dependencias de RFC-000 §10 se ejerce aquí de forma literal.

```mermaid
flowchart TB
    IN[Adaptadores de entrada: CLI, REST] --> APP[GenerateScenarios · EvaluateGeneration]
    APP --> DOMAIN[Dominio: UserStory, Scenario, Coverage]
    APP --> PORT[Puerto: ScenarioGenerator]
    TPL[TemplateScenarioGenerator] --> PORT
    LLM[LlmScenarioGenerator] --> PORT
    PARSE[GherkinParser · parser oficial Cucumber] --> APP
    DOMAIN -.no depende de.-> LLM
```

Consecuencias del diseño:

1. El harness de evaluación **no sabe cuál implementación está midiendo**. La comparación A/B es un cambio de binding, no una rama de código.
2. El dominio no importa tipos de ningún proveedor ni de ninguna librería de LLM. La librería vive en el adaptador de salida.
3. Cambiar de librería o de modelo tiene impacto localizado y no invalida el golden set ni las métricas históricas.

El puerto nace de la necesidad de esta capability, no de una categoría genérica anticipada. RFC-000 §13 aplica: no se extrae una abstracción de proveedor más estable hasta observar una segunda necesidad real.

## 6. Harness de evaluación

Es el núcleo de la contribución. Cada corrida produce un registro versionado.

| Métrica | Método | Naturaleza |
| --- | --- | --- |
| Validez sintáctica | Parseo con el parser oficial de Gherkin | Determinística |
| Cobertura de criterios | Criterios etiquetados / criterios declarados | Determinística |
| Diversidad de casos | Presencia de `NEGATIVE` y `EDGE_CASE` por historia | Determinística |
| Alucinación | Entidades en los pasos ausentes del vocabulario derivable de la historia | Determinística, con revisión de falsos positivos |
| Duplicación | Similitud entre escenarios de la misma suite | Determinística |
| Costo y latencia | Tokens, costo por historia, p95 | Determinística |
| Adecuación semántica | Revisión humana ciega sobre muestra del golden set | Humana, versionada |

Conforme a RFC-001 §15, un output exitoso no demuestra por sí solo que el diseño sea correcto: los criterios se declaran antes de implementar y la evaluación contrasta contra ellos.

### 6.1 Golden set

Treinta historias sintéticas en dominios de pagos, telecom y e-commerce, cada una con su suite de escenarios esperada escrita a mano. Bilingüe EN/ES. Versionado en el repositorio.

### 6.2 Suite de regresión de prompts

Los prompts se versionan como archivos. Cada modificación dispara una corrida completa del harness y registra el delta de métricas. Un cambio de prompt que degrada cualquier métrica por encima del umbral se trata como una regresión, no como una preferencia estilística.

## 7. Hipótesis

- **Claim:** para generar escenarios BDD desde una user story con criterios explícitos, un generador con LLM y salida estructurada supera de forma medible a un generador determinístico por plantillas en cobertura de criterios y diversidad de casos, sin exceder un umbral aceptable de alucinación.
- **Scope:** historias con criterios de aceptación explícitos, en inglés o español, en dominios de pagos, telecom y e-commerce. NO aplica a historias sin criterios, a generación de step definitions ni a la ejecución de las pruebas resultantes.
- **Prediction:** sobre el golden set, el generador con LLM cubre una fracción estrictamente mayor de criterios que el baseline y produce al menos un escenario negativo y uno de borde por historia, manteniendo validez sintáctica y alucinación dentro de los guardrails de §7.1.
- **Falsifier:** el baseline determinístico iguala o supera al LLM en cobertura sobre el golden set; o la alucinación supera el guardrail; o la validez sintáctica cae por debajo del guardrail; o el costo por historia hace inviable el uso. Cualquiera de estas condiciones se publica y cierra el piloto en contra de la hipótesis.
- **Evaluation:** corrida completa del harness sobre las treinta historias, para ambas implementaciones, con temperatura fija y prompt versionado. Revisión humana ciega sobre una muestra.
- **Review trigger:** primera corrida completa del harness; cambio de modelo o de librería; si el baseline gana.

### 7.1 Umbrales

Guardrails absolutos, declarados antes de implementar:

- Validez sintáctica: ≥ 95% de las salidas parsean como Gherkin válido.
- Alucinación: ≤ 15% de los pasos contienen entidades no derivables de la historia.

Los umbrales de cobertura **no se declaran todavía**. Conforme a RFC-001 §22, la primera corrida del baseline establece la línea de base y esta RFC no inventa umbrales sin datos. La predicción es relativa —el LLM supera al baseline— y el valor absoluto se fija después de medir.

## 8. Guardrail de entrega (RFC-000 §15)

- **Product outcome:** un case study público y bilingüe con la comparación medida entre generación determinística y generación con LLM, y la conversión de skills de "AI in QA" de H1 a H2 en el mapa de evidencia del portfolio.
- **Evidence horizon:** catorce días desde que esta RFC pase a `Proposed`, para la corrida del baseline y el harness. El resultado comparativo completo, treinta días.
- **Observable proof:** repositorio público con harness ejecutable, golden set versionado, resultados de ambas implementaciones publicados, y `TraceSkillEvidence` devolviendo nodos H2 para al menos tres skills de la categoría "AI in QA".

## 9. Orden de implementación

El orden es normativo, no una sugerencia de conveniencia.

1. Dominio, puerto y parser, con tests.
2. Generador determinístico por plantillas.
3. Golden set.
4. Harness de evaluación y corrida del baseline.
5. Generador con LLM detrás del mismo puerto.
6. Corrida comparativa y publicación de resultados.

El baseline y el harness se construyen **antes** que el generador con LLM. Invertir el orden permitiría racionalizar el resultado a posteriori y elegir umbrales que favorezcan a la implementación ya escrita. El orden protege la falsabilidad de la hipótesis.

## 10. Alternativas consideradas

### A. Asistente conversacional sobre el contenido del portfolio

Rechazada. Duplica una capability determinística existente, su salida no admite evaluación mecánica y no traza ninguna skill nueva. Es el caso analizado en §3.

### B. Solo generador determinístico, sin LLM

Diferida como resultado posible, no como decisión previa. Si el harness demuestra que el baseline alcanza la cobertura requerida, esta alternativa se convierte en la decisión final y la capability probabilística se descarta. P5 lo exige.

### C. Generador con LLM sin baseline comparativo

Rechazada. Sin baseline no hay forma de sostener que la IA aportó valor adicional. Es el error del experimento `ernesto-agents` y el motivo por el que esta RFC existe.

### D. Puerto único con dos implementaciones y harness compartido

Seleccionada. Permite comparar, hace la evaluación independiente de la implementación y deja el reemplazo de proveedor localizado en un adaptador.

## 11. Consecuencias

### Positivas

- P5 deja de ser un principio escrito y pasa a ser un experimento con resultado publicado.
- La evaluación de sistemas de IA queda demostrada con criterios mecánicos, no con juicio de otro modelo.
- Cuatro skills de "AI in QA" pueden pasar de H1 a H2 con artefacto público.
- El reemplazo de modelo, librería o proveedor no toca el dominio ni el golden set.

### Negativas

- Construir el baseline y el harness antes del LLM retrasa deliberadamente la parte visible del proyecto.
- El golden set es trabajo manual sostenido y debe mantenerse al evolucionar el contrato.
- La hipótesis puede resultar falsa, y en ese caso hay que publicarlo.

## 12. Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Sesgo de confirmación al fijar umbrales | Guardrails absolutos declarados antes de implementar; umbrales de cobertura fijados por el baseline |
| Golden set escrito para favorecer al LLM | Historias escritas antes de ver ninguna salida generada; revisión humana ciega |
| Filtración de información de cliente | Golden set exclusivamente sintético o público; RFC-001 §26 sin excepción |
| Alucinación medida con falsos positivos | Revisión manual de la muestra marcada; el método de detección se versiona y se corrige |
| Vendor lock-in | Puerto definido por la capability; librería confinada al adaptador de salida |
| El proyecto se convierte en un framework de agentes | Una sola capability, sin tools, sin memoria, sin autonomía. Cualquier cambio requiere nueva RFC |
| Costo del proveedor no controlado | Presupuesto por historia declarado como error esperable |

## 13. Criterios de aceptación

Esta RFC podrá pasar a `Proposed` cuando:

- el contrato de capability sea implementable sin elegir proveedor;
- el harness pueda ejecutarse sobre el baseline sin ninguna llamada a un LLM;
- el golden set exista y sea íntegramente sintético o público;
- los guardrails absolutos estén declarados y sean verificables.

Podrá pasar a `Accepted` cuando:

- exista una corrida completa del harness para ambas implementaciones;
- el resultado esté publicado, favorezca o no a la hipótesis;
- el costo por historia esté registrado;
- el case study público enlace el repositorio y los resultados.

## 14. Decisiones diferidas

- Librería concreta de integración con el modelo: se elige al implementar el paso 5, y queda confinada al adaptador.
- Runtime y orquestación de varias capabilities: RFC-006, si aparece una segunda capability probabilística.
- Extracción de un puerto de proveedor más estable: solo tras una segunda necesidad real, conforme a RFC-000 §13.
- Arquitectura de agentes: fuera de alcance. Requiere demostrar autonomía, planificación, herramientas o memoria como necesidades reales.
- Exposición pública de la capability en runtime: fuera de alcance. El portfolio permanece estático y publica resultados, no ejecución en vivo.

## 15. Triggers de revisión

Esta RFC DEBE revisarse cuando:

- se complete la primera corrida comparativa del harness;
- el baseline determinístico iguale o supere al LLM;
- se proponga agregar memoria, herramientas o autonomía a la capability;
- se proponga exponer la capability en el product plane con ejecución en vivo;
- cambie RFC-000 o RFC-001.
