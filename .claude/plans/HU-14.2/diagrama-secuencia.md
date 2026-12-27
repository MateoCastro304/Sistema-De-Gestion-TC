# HU-14.2 — Diagramas de secuencia: registrar un conjunto

Diseño previsto, todavía sin implementar. Muestran el camino sin errores del `POST /quotations/{quotationId}/items`.

## 1. El caso de uso

```mermaid
sequenceDiagram
    autonumber
    participant U as RegisterQuoteItem
    participant R as QuotationRepository
    participant C as CatalogDirectory
    participant P as PartDirectory
    participant F as ItemDocuments
    participant Q as quotation : Quotation

    U->>R: findById(quotationId)
    R-->>U: quotation
    U->>C: resolve(QuoteItem.referencesOf(input))
    C-->>U: catalog
    U->>F: assertExist(documentIds de todo el árbol)

    Note over U,Q: Transacción
    loop Cada pieza: primero las existentes, después las nuevas sin repetir
        U->>P: register(factoryId, userId, part)
        P-->>U: partId
    end
    U->>Q: assertDraft()
    loop Cada ítem del árbol, de arriba hacia abajo
        U->>F: attach(documentIds, partId, treePartIds)
    end
    U->>Q: registerItem(props, catalog)
    Note over Q: ver el diagrama 2
    Q-->>U: item
    U->>R: save(quotation)
```

## 2. Dentro del dominio

`raiz` y `componente` son dos objetos de la misma clase, `QuoteItem`.

```mermaid
sequenceDiagram
    autonumber
    participant U as RegisterQuoteItem
    participant Q as quotation : Quotation
    participant I as raiz : QuoteItem
    participant H as componente : QuoteItem
    participant R as QuotationRepository

    U->>Q: registerItem(props, catalog)
    Q->>Q: assertDraft()
    Q->>I: create(props, catalog)
    I->>I: ItemRules (datos y partidas)
    I->>I: assertSuppliers(catalog)
    loop Cada elemento de props.components
        I->>H: createComponent(props, catalog)
        H->>H: ItemRules (cantidad por conjunto y partidas)
        H->>H: createComponent(...) por cada subcomponente
        H-->>I: componente
    end
    I->>I: assertHasComponents()
    I->>I: assertHasCost()
    I-->>Q: item
    Q->>Q: items.push(item)
    Q-->>U: item

    U->>R: save(quotation)
    R->>Q: totals()
    Q->>I: price(generalDiscount)
    I->>I: costs(quantity)
    I->>I: lineCosts()
    loop Cada componente
        I->>H: costs(quantity del padre × cantidad por conjunto)
        H->>H: lineCosts()
        H->>H: costs(...) de sus subcomponentes
        H-->>I: totalCost
    end
    I-->>Q: precios del ítem
    Q-->>R: totales
```
