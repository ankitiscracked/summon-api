import { saveLink } from "../database/database"
import { StandaloneLinkPayload } from "../../types"


const getLink(linkPayload: StandaloneLinkPayload) {
    return linkPayload
}

export const saveStandaloneLink = async (linkPayload: StandaloneLinkPayload) => {
    const link = getLink(linkPayload)
    const result = await saveLink(link);
    return result; 
}