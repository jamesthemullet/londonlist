// Disabling shadowCRUD also removes the generated types and fields, so everything
// the resolvers in this directory need from those content types has to be declared here.
export const typeDefs = `
  type ListItem {
    documentId: ID!
    osm_id: String!
    name: String!
    lat: Float
    lng: Float
    category: String
    area: String
    completed: Boolean
    visitedAt: DateTime
    notes: String
  }
  input ListItemInput {
    osm_id: String!
    name: String!
    lat: Float
    lng: Float
    category: String
    area: String
    completed: Boolean
    visitedAt: DateTime
    notes: String
    list: ID
  }
  input ListItemUpdateInput {
    completed: Boolean
    visitedAt: DateTime
    notes: String
  }
  input ListItemDocumentIdFilter {
    eq: ID
  }
  input ListItemListFilter {
    documentId: ListItemDocumentIdFilter
  }
  input ListItemFilters {
    list: ListItemListFilter
  }
  type ListEntity {
    documentId: ID!
    name: String!
    isPublic: Boolean!
    viewCount: Int
    copyCount: Int
    description: String
    itemCount: Int
    completedCount: Int
  }
  type PublicPlace {
    osm_id: String!
    name: String!
    category: String
    area: String
    lat: Float
    lng: Float
  }
  type PlanLimits {
    freeListLimit: Int!
    freeItemLimit: Int!
  }
  extend type UsersPermissionsMe {
    isPro: Boolean
  }
  extend type Query {
    myLists: [ListEntity]
    listItems(filters: ListItemFilters, sort: [String]): [ListItem]!
    place(osm_id: String!): PublicPlace
    placesByArea(area: String!): [PublicPlace]
    relatedPlaces(osm_id: String!, limit: Int): [PublicPlace!]!
    allPlaces(limit: Int): [PublicPlace!]!
    planLimits: PlanLimits!
  }
  extend type Mutation {
    createListItem(data: ListItemInput!): ListItem
    updateListItem(documentId: ID!, data: ListItemUpdateInput!): ListItem
    deleteListItem(documentId: ID!): DeleteMutationResponse
    createMyList(name: String!, description: String): ListEntity
    updateMyList(documentId: ID!, name: String, isPublic: Boolean, description: String): ListEntity
    deleteMyList(documentId: ID!): Boolean
    copyPublicList(sourceDocumentId: ID!, sourceUsername: String!): ListEntity
    submitCityInterest(city: String!): Boolean
  }
`;
