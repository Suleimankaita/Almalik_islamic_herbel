import {
    fetchBaseQuery,
    createApi,
    type BaseQueryFn,
    type FetchArgs,
    type FetchBaseQueryError
} from "@reduxjs/toolkit/query/react";

import { Mutex } from "async-mutex";
import { setToken, SetUserDetails } from "../AppSlice";


// Mutex for preventing multiple refresh calls
const mutex = new Mutex();


// Base Query
const baseQuery = fetchBaseQuery({
    baseUrl: import.meta.env.VITE_URI,

    credentials: "include",

    prepareHeaders: (headers, { getState }) => {

        const state = getState() as {
            Appslice?: {
                Token?: string;
            }
        };

        const token = state.Appslice?.Token;

        if (token) {
            headers.set(
                "authorization",
                `Bearer ${token}`
            );
        }

        return headers;
    }
});



// Custom Error Type
interface ErrorResponse {
    message?: string;
}


// Base Query With Refresh Token
const baseQueryWithReauth: BaseQueryFn<
    string | FetchArgs,
    unknown,
    FetchBaseQueryError
> = async (args, api, extraOptions) => {
    await mutex.waitForUnlock();

    let result = await baseQuery(
        args,
        api,
        extraOptions
    );

    if (result.error?.status === 401) {
        if (!mutex.isLocked()) {
            const release = await mutex.acquire();

            try {
                const refreshResult = await baseQuery(
                    {
                        url: "/api/auth/refresh",
                        method: "POST"
                    },
                    api,
                    extraOptions
                );

                if (typeof refreshResult.data === "string") {
                    api.dispatch(setToken(refreshResult.data));
                    result = await baseQuery(
                        args,
                        api,
                        extraOptions
                    );
                } else if (
                    refreshResult.error?.status === 401 ||
                    refreshResult.error?.status === 403
                ) {
                    api.dispatch(setToken(null));
                    api.dispatch(SetUserDetails(null));
                    if (window.location.pathname !== "/login") {
                        window.location.href = "/login";
                    }
                }
            } finally {
                release();
            }
        } else {
            await mutex.waitForUnlock();
            result = await baseQuery(
                args,
                api,
                extraOptions
            );
        }
    }

    if (result.error?.status === 403) {
        const errorData = result.error as FetchBaseQueryError;
        const message = (errorData.data as ErrorResponse)?.message;

        if (message === "Invalid refresh token") {
            api.dispatch(setToken(null));
            api.dispatch(SetUserDetails(null));
            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }
    }

    return result;
};





 const apiSlice = createApi({

    reducerPath:"api",


    baseQuery:baseQueryWithReauth,


    tagTypes:[
        "POST",
        "USER",
        "SystemConfig",
        "Shareholders",
        "Integrations",
        "Nodes",
        "Dashboard",
        "Products",
        "Sales",
        "Loans",
        "Expenses"
    ],



    endpoints:(builder)=>({


        refresh:builder.mutation<
            unknown,
            void
        >({

            query:()=>({

                url:"/api/auth/refresh",

                method:"POST"

            })

        })


    })

});



export const {
    useRefreshMutation

} = apiSlice;

export default apiSlice