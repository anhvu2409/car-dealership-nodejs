import { useParams, useNavigate, useLocation } from "react-router-dom";

function withRouter(Component) {
    function ComponentWithRouterProp(props) {
        const location = useLocation();
        let params = useParams();
        let navigate = useNavigate();
        return <Component {...props} location={location} params={params} navigate={navigate} />;
    }

    return ComponentWithRouterProp;
}

export default withRouter;