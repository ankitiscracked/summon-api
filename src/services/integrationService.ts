import { DataSource, DataSourcePayload, QueryResult } from "../../types";
import { db } from "../database/firebase";

export const registerDataSource = async (
  dataSource: DataSourcePayload
): Promise<QueryResult> => {
  const result = <QueryResult>{};

  try {
    db.collection("dataSources").add({
      ...dataSource,
      connectionStatus: "SUCCESS",
    });
    result.success = true;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const getDataSource = async (serviceName: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection("dataSources")
      .where("serviceName", "==", serviceName)
      .get();

    if (!snapshot.empty) {
      result.data = snapshot.docs[0].data();
      result.success = true;
    }
  } catch (error) {
    console.log(error);
  }

  return result;
};

export const pullData = (dataSourceId: string) => {};
